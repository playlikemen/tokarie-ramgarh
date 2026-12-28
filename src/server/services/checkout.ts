import "server-only";
import { randomBytes } from "node:crypto";
import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  lt,
  ne,
  sql,
} from "drizzle-orm";
import { env } from "@/env";
import { formatINR } from "@/lib/money";
import { features } from "@/server/config";
import { db } from "@/server/db/client";
import { user as userTable, userAddresses } from "@/server/db/schema/auth";
import { coupons } from "@/server/db/schema/coupons";
import { cartItems, carts } from "@/server/db/schema/engagement";
import { deliveryZones } from "@/server/db/schema/geo";
import {
  notificationDeliveries,
  notifications,
} from "@/server/db/schema/notifications";
import {
  couponRedemptions,
  orderItems,
  orderStatusHistory,
  orders,
  type ShippingAddressSnapshot,
} from "@/server/db/schema/orders";
import { payments } from "@/server/db/schema/payments";
import { AppError } from "@/server/errors";
import { log } from "@/server/log";
import {
  createGatewayOrder,
  type RazorpayGatewayOrder,
} from "@/server/payments/razorpay";
import type { PlaceOrderInput } from "@/server/validators/checkout";
import { createUserAddress } from "./addresses";
import { audit } from "./audit";
import { clearCartLinesInTx } from "./cart";
import { commitReservedStock, reserveStock } from "./inventory";
import { transitionOrderStatus } from "./order-status";
import { quote, type QuoteIssue, type QuoteResult } from "./pricing";
import { dispatchPendingNotifications } from "./notifications";
import { getDeliverySettings } from "./settings";

export type PlaceOrderOutcome =
  | {
      outcome: "blocked";
      issues: QuoteIssue[];
      quote: QuoteResult;
    }
  | {
      outcome: "created";
      orderId: string;
      orderNumber: string;
      paymentMethod: "cod" | "razorpay";
      totalPaise: number;
      gateway?: RazorpayGatewayOrder & {
        prefill: {
          name: string;
          email: string;
          contact: string;
        };
      };
    };

function buildOrderNumber(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = randomBytes(3).toString("hex").toUpperCase();
  return `TR-${y}${m}${d}-${rand}`;
}

export async function placeOrder(
  userId: string,
  input: PlaceOrderInput,
  meta?: { ipHash?: string | null; userAgent?: string | null },
): Promise<PlaceOrderOutcome> {
  // 1. Idempotency check
  const [existingOrder] = await db
    .select()
    .from(orders)
    .where(eq(orders.idempotencyKey, input.idempotencyKey))
    .limit(1);

  if (existingOrder) {
    if (existingOrder.userId !== userId) {
      throw AppError.forbidden("Idempotency key belongs to another user.");
    }

    const awaitingOnlinePayment =
      existingOrder.paymentMethod === "razorpay" &&
      existingOrder.paymentStatus !== "paid" &&
      existingOrder.status === "placed";

    if (existingOrder.paymentMethod !== input.paymentMethod) {
      if (input.paymentMethod === "cod" && awaitingOnlinePayment) {
        const switched = await switchOrderToCod(userId, existingOrder.id);
        return {
          outcome: "created",
          orderId: switched.orderId,
          orderNumber: switched.orderNumber,
          paymentMethod: "cod",
          totalPaise: existingOrder.totalPaise,
        };
      }
      throw AppError.conflict(
        "This order was already placed with a different payment method.",
      );
    }

    if (awaitingOnlinePayment && features.onlinePayments && env.RAZORPAY_KEY_ID) {
      const [latestPayment] = await db
        .select()
        .from(payments)
        .where(eq(payments.orderId, existingOrder.id))
        .orderBy(desc(payments.createdAt))
        .limit(1);

      if (latestPayment?.razorpayOrderId && latestPayment.status === "pending") {
        return {
          outcome: "created",
          orderId: existingOrder.id,
          orderNumber: existingOrder.orderNumber,
          paymentMethod: "razorpay",
          totalPaise: existingOrder.totalPaise,
          gateway: {
            razorpayOrderId: latestPayment.razorpayOrderId,
            amountPaise: existingOrder.totalPaise,
            currency: "INR",
            keyId: env.RAZORPAY_KEY_ID,
            prefill: {
              name: existingOrder.contactName,
              email: existingOrder.contactEmail,
              contact: existingOrder.contactPhone,
            },
          },
        };
      }

      const retried = await retryRazorpayPayment(userId, existingOrder.id);
      return {
        outcome: "created",
        orderId: retried.orderId,
        orderNumber: retried.orderNumber,
        paymentMethod: "razorpay",
        totalPaise: existingOrder.totalPaise,
        gateway: retried.gateway,
      };
    }

    return {
      outcome: "created",
      orderId: existingOrder.id,
      orderNumber: existingOrder.orderNumber,
      paymentMethod: existingOrder.paymentMethod,
      totalPaise: existingOrder.totalPaise,
    };
  }

  if (input.paymentMethod === "razorpay" && !features.onlinePayments) {
    throw AppError.validation(
      "Online payments are not enabled right now. Please select Cash on Delivery.",
    );
  }

  // 2. Load customer & shipping address
  const [customer] = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      phone: userTable.phone,
    })
    .from(userTable)
    .where(eq(userTable.id, userId))
    .limit(1);

  if (!customer) {
    throw AppError.unauthenticated();
  }

  let addressSnapshot: ShippingAddressSnapshot;
  if (input.addressId) {
    const [addr] = await db
      .select()
      .from(userAddresses)
      .where(
        and(
          eq(userAddresses.id, input.addressId),
          eq(userAddresses.userId, userId),
        ),
      )
      .limit(1);
    if (!addr) {
      throw AppError.notFound("Selected shipping address was not found.");
    }
    addressSnapshot = {
      label: addr.label,
      fullName: addr.fullName,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2,
      landmark: addr.landmark,
      city: addr.city,
      district: addr.district,
      state: addr.state,
      pincode: addr.pincode,
      localityId: addr.localityId,
    };
  } else if (input.newAddress) {
    const saved = await createUserAddress(userId, input.newAddress);
    addressSnapshot = {
      label: saved.label,
      fullName: saved.fullName,
      phone: saved.phone,
      line1: saved.line1,
      line2: saved.line2,
      landmark: saved.landmark,
      city: saved.city,
      district: saved.district,
      state: saved.state,
      pincode: saved.pincode,
      localityId: saved.localityId,
    };
  } else {
    throw AppError.validation("Shipping address is required.");
  }

  // 3. Execute atomic order creation transaction
  const txResult = await db.transaction(async (tx) => {
    let quoteInputLines: Array<{
      variantId: string;
      quantity: number;
      expectedPricePaise?: number;
    }> = [];
    let effectiveCoupon = input.couponCode ?? null;

    if (input.buyNow) {
      quoteInputLines = [
        {
          variantId: input.buyNow.variantId,
          quantity: input.buyNow.quantity,
        },
      ];
    } else {
      const [userCart] = await tx
        .select()
        .from(carts)
        .where(eq(carts.userId, userId))
        .limit(1);

      if (!userCart) {
        throw AppError.validation("Your cart is empty.");
      }

      const rows = await tx
        .select({
          variantId: cartItems.variantId,
          quantity: cartItems.quantity,
          addedPricePaise: cartItems.addedPricePaise,
        })
        .from(cartItems)
        .where(eq(cartItems.cartId, userCart.id))
        .orderBy(asc(cartItems.createdAt));

      quoteInputLines = rows.map((r) => ({
        variantId: r.variantId,
        quantity: r.quantity,
        expectedPricePaise: r.addedPricePaise,
      }));
      effectiveCoupon = effectiveCoupon ?? userCart.couponCode;
    }

    if (quoteInputLines.length === 0) {
      throw AppError.validation("Your cart has no items to order.");
    }

    const q = await quote(
      {
        lines: quoteInputLines,
        couponCode: effectiveCoupon,
        pincode: addressSnapshot.pincode,
        userId,
      },
      tx,
    );

    if (q.hasBlockingIssues || q.lines.length === 0) {
      return {
        outcome: "blocked" as const,
        issues: q.issues,
        quote: q,
      };
    }

    if (input.couponCode && !q.coupon) {
      const issues = q.issues.map((issue) =>
        issue.code === "COUPON_INVALID" ? { ...issue, blocking: true } : issue,
      );
      if (!issues.some((issue) => issue.code === "COUPON_INVALID")) {
        issues.push({
          code: "COUPON_INVALID",
          message: `Coupon "${input.couponCode}" can no longer be applied.`,
          blocking: true,
        });
      }
      return {
        outcome: "blocked" as const,
        issues,
        quote: q,
      };
    }

    if (
      input.expectedTotalPaise !== undefined &&
      q.totalPaise !== input.expectedTotalPaise
    ) {
      const totalChanged: QuoteIssue = {
        code: "TOTAL_CHANGED",
        message: `Your order total changed from ${formatINR(input.expectedTotalPaise)} to ${formatINR(q.totalPaise)}. Please review before placing the order.`,
        blocking: true,
      };
      return {
        outcome: "blocked" as const,
        issues: [...q.issues, totalChanged],
        quote: { ...q, issues: [...q.issues, { ...totalChanged, blocking: false }] },
      };
    }

    if (input.paymentMethod === "cod" && !q.codEligible) {
      return {
        outcome: "blocked" as const,
        issues: [
          ...q.issues,
          {
            code: "COD_UNAVAILABLE" as const,
            message: `Cash on Delivery is unavailable for PIN ${addressSnapshot.pincode} or order total exceeds the COD limit.`,
            blocking: true,
          },
        ],
        quote: q,
      };
    }

    const now = new Date();
    const orderNumber = buildOrderNumber();
    const reservationExpiresAt =
      input.paymentMethod === "razorpay"
        ? new Date(now.getTime() + 15 * 60 * 1000)
        : null;

    const [createdOrder] = await tx
      .insert(orders)
      .values({
        orderNumber,
        idempotencyKey: input.idempotencyKey,
        userId,
        status: "placed",
        paymentMethod: input.paymentMethod,
        paymentStatus: "pending",
        contactName: addressSnapshot.fullName,
        contactPhone: addressSnapshot.phone,
        contactEmail: customer.email,
        shippingAddress: addressSnapshot,
        deliveryInstructions: input.deliveryInstructions ?? null,
        itemsSubtotalPaise: q.itemsSubtotalPaise,
        discountPaise: q.discountPaise,
        shippingPaise: q.shippingPaise,
        totalPaise: q.totalPaise,
        couponId: q.coupon?.id ?? null,
        couponCode: q.coupon?.code ?? null,
        reservationExpiresAt,
        placedAt: now,
      })
      .returning();

    if (!createdOrder) {
      throw new Error("Failed to insert order.");
    }

    await tx.insert(orderItems).values(
      q.lines.map((line) => ({
        orderId: createdOrder.id,
        productId: line.productId,
        variantId: line.variantId,
        sellerId: line.sellerId,
        productName: line.productName,
        variantName: line.variantName,
        sku: line.sku,
        imageUrl: line.imageUrl,
        unitPricePaise: line.unitPricePaise,
        unitMrpPaise: line.unitMrpPaise,
        quantity: line.quantity,
        lineDiscountPaise: line.lineDiscountPaise,
        lineTotalPaise: line.lineTotalPaise,
      })),
    );

    const stockLines = q.lines.map((l) => ({
      variantId: l.variantId,
      quantity: l.quantity,
    }));

    await reserveStock(tx, stockLines, {
      orderId: createdOrder.id,
      actorUserId: userId,
      note: `Order ${orderNumber} placed (${input.paymentMethod})`,
    });

    if (input.paymentMethod === "cod") {
      await commitReservedStock(tx, stockLines, {
        orderId: createdOrder.id,
        actorUserId: userId,
        note: `COD order ${orderNumber} committed`,
      });
    }

    if (q.coupon) {
      const [lockedCoupon] = await tx
        .select()
        .from(coupons)
        .where(eq(coupons.id, q.coupon.id))
        .for("update")
        .limit(1);

      if (!lockedCoupon || !lockedCoupon.isActive) {
        throw AppError.conflict("Applied coupon is no longer valid.");
      }

      if (lockedCoupon.firstOrderOnly) {
        const [priorOrder] = await tx
          .select({ id: orders.id })
          .from(orders)
          .where(
            and(
              eq(orders.userId, userId),
              ne(orders.status, "cancelled"),
              ne(orders.id, createdOrder.id),
            ),
          )
          .limit(1);
        if (priorOrder) {
          throw AppError.conflict(
            `Coupon "${lockedCoupon.code}" is valid on your first order only.`,
          );
        }
      }

      if (lockedCoupon.perCustomerLimit !== null) {
        const [custCount] = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(couponRedemptions)
          .where(
            and(
              eq(couponRedemptions.couponId, lockedCoupon.id),
              eq(couponRedemptions.userId, userId),
            ),
          );
        if ((custCount?.count ?? 0) >= lockedCoupon.perCustomerLimit) {
          throw AppError.conflict(
            `Coupon "${lockedCoupon.code}" customer limit reached.`,
          );
        }
      }

      const bumped = await tx
        .update(coupons)
        .set({
          timesUsed: sql`${coupons.timesUsed} + 1`,
          updatedAt: now,
        })
        .where(
          and(
            eq(coupons.id, lockedCoupon.id),
            sql`(${coupons.usageLimit} IS NULL OR ${coupons.timesUsed} < ${lockedCoupon.usageLimit})`,
          ),
        )
        .returning({ id: coupons.id });

      if (bumped.length === 0) {
        throw AppError.conflict(
          `Coupon "${lockedCoupon.code}" has reached its usage limit.`,
        );
      }

      await tx.insert(couponRedemptions).values({
        couponId: lockedCoupon.id,
        userId,
        orderId: createdOrder.id,
        discountPaise: q.coupon.discountPaise,
      });
    }

    await tx.insert(orderStatusHistory).values({
      orderId: createdOrder.id,
      fromStatus: null,
      toStatus: "placed",
      note:
        input.paymentMethod === "cod"
          ? "Order placed with Cash on Delivery."
          : "Order placed; awaiting online payment confirmation.",
      actorUserId: userId,
      actorType: "customer",
    });

    if (!input.buyNow) {
      await clearCartLinesInTx(
        tx,
        userId,
        q.lines.map((l) => l.variantId),
      );
    }

    const [notif] = await tx
      .insert(notifications)
      .values({
        userId,
        type: "order_placed",
        title: `Order ${orderNumber} placed`,
        body:
          input.paymentMethod === "cod"
            ? `Your Cash on Delivery order ${orderNumber} has been received.`
            : `Complete payment for order ${orderNumber} within 15 minutes to confirm your items.`,
        href: `/account/orders/${createdOrder.id}`,
        orderId: createdOrder.id,
      })
      .returning({ id: notifications.id });

    if (notif) {
      await tx.insert(notificationDeliveries).values({
        notificationId: notif.id,
        channel: "in_app",
        status: "sent",
      });
    }

    await audit(
      tx,
      {
        user: { id: customer.id },
        ipHash: meta?.ipHash ?? null,
        userAgent: meta?.userAgent ?? null,
      },
      {
        action: "order.placed",
        entityType: "order",
        entityId: createdOrder.id,
        after: {
          orderNumber,
          paymentMethod: input.paymentMethod,
          totalPaise: q.totalPaise,
          couponCode: q.coupon?.code ?? null,
        },
      },
    );

    return {
      outcome: "created" as const,
      orderId: createdOrder.id,
      orderNumber: createdOrder.orderNumber,
      paymentMethod: createdOrder.paymentMethod,
      totalPaise: createdOrder.totalPaise,
      contactName: createdOrder.contactName,
      contactEmail: createdOrder.contactEmail,
      contactPhone: createdOrder.contactPhone,
    };
  });

  if (txResult.outcome === "blocked") {
    return txResult;
  }

  try {
    await dispatchPendingNotifications(2);
  } catch {
    // External delivery errors never fail an already placed order
  }

  if (txResult.paymentMethod === "razorpay") {
    const gatewayOrder = await createGatewayOrder({
      amountPaise: txResult.totalPaise,
      receipt: txResult.orderNumber,
      orderId: txResult.orderId,
    });

    await db.insert(payments).values({
      orderId: txResult.orderId,
      method: "razorpay",
      status: "pending",
      amountPaise: txResult.totalPaise,
      currency: gatewayOrder.currency,
      razorpayOrderId: gatewayOrder.razorpayOrderId,
    });

    return {
      outcome: "created",
      orderId: txResult.orderId,
      orderNumber: txResult.orderNumber,
      paymentMethod: "razorpay",
      totalPaise: txResult.totalPaise,
      gateway: {
        ...gatewayOrder,
        prefill: {
          name: txResult.contactName,
          email: txResult.contactEmail,
          contact: txResult.contactPhone,
        },
      },
    };
  }

  return {
    outcome: "created",
    orderId: txResult.orderId,
    orderNumber: txResult.orderNumber,
    paymentMethod: "cod",
    totalPaise: txResult.totalPaise,
  };
}

export async function retryRazorpayPayment(
  userId: string,
  orderId: string,
): Promise<{
  orderId: string;
  orderNumber: string;
  gateway: RazorpayGatewayOrder & {
    prefill: { name: string; email: string; contact: string };
  };
}> {
  if (!features.onlinePayments) {
    throw AppError.validation("Online payments are currently disabled.");
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) {
    throw AppError.notFound("Order not found.");
  }
  if (order.userId !== userId) {
    throw AppError.forbidden("You cannot pay for this order.");
  }
  if (order.status !== "placed" || order.paymentStatus === "paid") {
    throw AppError.conflict("This order is not awaiting payment.");
  }
  if (order.reservationExpiresAt && order.reservationExpiresAt <= new Date()) {
    throw AppError.conflict(
      "Your payment reservation expired. Please place a fresh order.",
    );
  }

  const prefill = {
    name: order.contactName,
    email: order.contactEmail,
    contact: order.contactPhone,
  };

  // Reusing the gateway order means at most one attempt can capture, so a
  // retry can't double-charge the customer.
  const [reusable] = await db
    .select()
    .from(payments)
    .where(
      and(
        eq(payments.orderId, order.id),
        inArray(payments.status, ["pending", "failed"]),
        eq(payments.amountPaise, order.totalPaise),
        isNotNull(payments.razorpayOrderId),
      ),
    )
    .orderBy(desc(payments.createdAt))
    .limit(1);

  if (reusable?.razorpayOrderId && env.RAZORPAY_KEY_ID) {
    if (reusable.status === "failed") {
      await db
        .update(payments)
        .set({ status: "pending", updatedAt: new Date() })
        .where(and(eq(payments.id, reusable.id), eq(payments.status, "failed")));
    }
    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      gateway: {
        razorpayOrderId: reusable.razorpayOrderId,
        amountPaise: reusable.amountPaise,
        currency: reusable.currency,
        keyId: env.RAZORPAY_KEY_ID,
        prefill,
      },
    };
  }

  const gatewayOrder = await createGatewayOrder({
    amountPaise: order.totalPaise,
    receipt: `${order.orderNumber}-R`,
    orderId: order.id,
  });

  await db.insert(payments).values({
    orderId: order.id,
    method: "razorpay",
    status: "pending",
    amountPaise: order.totalPaise,
    currency: gatewayOrder.currency,
    razorpayOrderId: gatewayOrder.razorpayOrderId,
  });

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    gateway: {
      ...gatewayOrder,
      prefill,
    },
  };
}

export async function switchOrderToCod(
  userId: string,
  orderId: string,
): Promise<{ orderId: string; orderNumber: string }> {
  const settings = await getDeliverySettings();

  return db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .for("update")
      .limit(1);

    if (!order) {
      throw AppError.notFound("Order not found.");
    }
    if (order.userId !== userId) {
      throw AppError.forbidden("You cannot modify this order.");
    }
    if (
      order.status !== "placed" ||
      order.paymentMethod !== "razorpay" ||
      order.paymentStatus === "paid"
    ) {
      throw AppError.conflict("This order cannot be switched to Cash on Delivery.");
    }
    if (order.reservationExpiresAt && order.reservationExpiresAt <= new Date()) {
      throw AppError.conflict(
        "Your item reservation has expired. Please place a new order.",
      );
    }

    const [zone] = await tx
      .select({
        isServiceable: deliveryZones.isServiceable,
        codAvailable: deliveryZones.codAvailable,
      })
      .from(deliveryZones)
      .where(eq(deliveryZones.pincode, order.shippingAddress.pincode))
      .limit(1);

    const devFallbackAllowed =
      settings.allowAllPincodesInDev &&
      env.NODE_ENV !== "production" &&
      env.NODE_ENV !== "test";
    const zoneAllowsCod = zone
      ? zone.isServiceable && zone.codAvailable
      : devFallbackAllowed;

    if (
      !settings.codEnabled ||
      !zoneAllowsCod ||
      order.totalPaise > settings.codMaxOrderPaise
    ) {
      throw AppError.validation(
        "Cash on Delivery is not eligible for this order or PIN code.",
      );
    }

    const items = await tx
      .select({
        variantId: orderItems.variantId,
        quantity: orderItems.quantity,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    await commitReservedStock(tx, items, {
      orderId: order.id,
      actorUserId: userId,
      note: `Switched order ${order.orderNumber} from Razorpay to COD`,
    });

    await tx
      .update(orders)
      .set({
        paymentMethod: "cod",
        paymentStatus: "pending",
        reservationExpiresAt: null,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id));

    await tx.insert(orderStatusHistory).values({
      orderId: order.id,
      fromStatus: order.status,
      toStatus: order.status,
      note: "Switched payment method to Cash on Delivery.",
      actorUserId: userId,
      actorType: "customer",
    });

    const [notif] = await tx
      .insert(notifications)
      .values({
        userId,
        type: "order_placed",
        title: `Order ${order.orderNumber} switched to COD`,
        body: `Your order ${order.orderNumber} will be collected as Cash on Delivery.`,
        href: `/account/orders/${order.id}`,
        orderId: order.id,
      })
      .returning({ id: notifications.id });

    if (notif) {
      await tx.insert(notificationDeliveries).values({
        notificationId: notif.id,
        channel: "in_app",
        status: "sent",
      });
    }

    return { orderId: order.id, orderNumber: order.orderNumber };
  });
}

export async function getCheckoutSuccessOrder(
  userId: string,
  orderNumber: string,
) {
  const [order] = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      userId: orders.userId,
      status: orders.status,
      paymentMethod: orders.paymentMethod,
      paymentStatus: orders.paymentStatus,
      totalPaise: orders.totalPaise,
      itemsSubtotalPaise: orders.itemsSubtotalPaise,
      discountPaise: orders.discountPaise,
      shippingPaise: orders.shippingPaise,
      shippingAddress: orders.shippingAddress,
      reservationExpiresAt: orders.reservationExpiresAt,
      placedAt: orders.placedAt,
    })
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1);

  if (!order || order.userId !== userId) {
    return null;
  }

  const items = await db
    .select({
      id: orderItems.id,
      productName: orderItems.productName,
      variantName: orderItems.variantName,
      quantity: orderItems.quantity,
      lineTotalPaise: orderItems.lineTotalPaise,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  return {
    ...order,
    items,
  };
}

const EXPIRE_BATCH_SIZE = 15;
const CRON_DISPATCH_LIMIT = 10;

export async function expireUnpaidReservations(): Promise<{
  expiredCount: number;
  orderNumbers: string[];
}> {
  const now = new Date();
  const expired = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
    })
    .from(orders)
    .where(
      and(
        eq(orders.status, "placed"),
        eq(orders.paymentMethod, "razorpay"),
        inArray(orders.paymentStatus, ["pending", "failed"]),
        lt(orders.reservationExpiresAt, now),
      ),
    )
    .orderBy(asc(orders.reservationExpiresAt))
    // Bounded to stay within the Workers subrequest budget; the next cron run picks up the rest.
    .limit(EXPIRE_BATCH_SIZE);

  const cancelledNumbers: string[] = [];

  for (const row of expired) {
    try {
      const res = await transitionOrderStatus(
        {
          orderId: row.id,
          toStatus: "cancelled",
          actorType: "system",
          note: "Payment not completed in time",
        },
        { dispatchLimit: 0 },
      );
      if (!res.skipped) {
        cancelledNumbers.push(row.orderNumber);
      }
    } catch (error) {
      log.error("cron.expire_reservation_failed", {
        orderId: row.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  try {
    await dispatchPendingNotifications(CRON_DISPATCH_LIMIT);
  } catch (error) {
    log.error("cron.dispatch_notifications_failed", {
      error: error instanceof Error ? error.message : String(error),
    });
  }

  return {
    expiredCount: cancelledNumbers.length,
    orderNumbers: cancelledNumbers,
  };
}

import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, asc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { env } from "@/env";
import { features } from "@/server/config";
import { db, type DbOrTx } from "@/server/db/client";
import {
  notificationDeliveries,
  notifications,
} from "@/server/db/schema/notifications";
import { orderItems, orders } from "@/server/db/schema/orders";
import { payments, refunds } from "@/server/db/schema/payments";
import { AppError } from "@/server/errors";
import { log } from "@/server/log";
import { commitReservedStock } from "@/server/services/inventory";
import { transitionOrderStatusInTx } from "@/server/services/order-status";

/** failureCode marker on a captured payment that duplicates an already-paid order. */
export const DUPLICATE_CAPTURE_CODE = "DUPLICATE_CAPTURE";
/** failureCode marker on a payment captured after its order was cancelled. */
export const CAPTURED_AFTER_CANCEL_CODE = "CAPTURED_AFTER_CANCEL";

type RefundStatus = (typeof refunds.$inferSelect)["status"];

/**
 * Sums an order's refunds in the given statuses. Refunds of duplicate captures
 * are excluded: they return extra money and never count against the order total.
 */
export async function sumOrderRefundsPaise(
  dbOrTx: DbOrTx,
  orderId: string,
  statuses: RefundStatus[],
): Promise<number> {
  const [row] = await dbOrTx
    .select({
      total: sql<number>`coalesce(sum(${refunds.amountPaise}), 0)::int`,
    })
    .from(refunds)
    .leftJoin(payments, eq(refunds.paymentId, payments.id))
    .where(
      and(
        eq(refunds.orderId, orderId),
        inArray(refunds.status, statuses),
        or(
          isNull(payments.failureCode),
          ne(payments.failureCode, DUPLICATE_CAPTURE_CODE),
        ),
      ),
    );
  return Number(row?.total ?? 0);
}

export interface RazorpayGatewayOrder {
  razorpayOrderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
}

function safeHexCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function verifyPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const secret = env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;

  const expected = createHmac("sha256", secret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");

  return safeHexCompare(expected, params.razorpaySignature);
}

export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
): boolean {
  const secret = env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) return false;

  const expected = createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  return safeHexCompare(expected, signatureHeader);
}

export async function createGatewayOrder(params: {
  amountPaise: number;
  receipt: string;
  orderId: string;
}): Promise<RazorpayGatewayOrder> {
  if (
    !features.onlinePayments ||
    !env.RAZORPAY_KEY_ID ||
    !env.RAZORPAY_KEY_SECRET
  ) {
    throw AppError.paymentFailed(
      "Online payments are not configured right now. Please choose Cash on Delivery.",
    );
  }

  const basicAuth = Buffer.from(
    `${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`,
  ).toString("base64");

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: "INR",
      receipt: params.receipt,
      notes: {
        orderId: params.orderId,
      },
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    log.error("razorpay.create_order_failed", {
      status: res.status,
      orderId: params.orderId,
      body: errText.slice(0, 300),
    });
    throw AppError.paymentFailed(
      "Could not start online payment gateway. Please try again or use Cash on Delivery.",
    );
  }

  const data = (await res.json()) as {
    id: string;
    amount: number;
    currency: string;
  };

  return {
    razorpayOrderId: data.id,
    amountPaise: data.amount,
    currency: data.currency || "INR",
    keyId: env.RAZORPAY_KEY_ID,
  };
}

export async function markPaymentCaptured(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature?: string | null;
  amountPaise?: number;
  gatewayMethod?: string | null;
  utrReference?: string | null;
  gatewayFeePaise?: number;
  rawPayload?: Record<string, unknown>;
}): Promise<{
  alreadyCaptured: boolean;
  amountMismatch?: boolean;
  refundPending?: boolean;
  orderId: string;
  orderNumber: string;
}> {
  return db.transaction(async (tx) => {
    const [payment] = await tx
      .select()
      .from(payments)
      .where(eq(payments.razorpayOrderId, params.razorpayOrderId))
      .for("update")
      .limit(1);

    if (!payment) {
      throw AppError.notFound("Payment record not found for gateway order.");
    }

    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, payment.orderId))
      .for("update")
      .limit(1);

    if (!order) {
      throw AppError.notFound("Order not found for payment.");
    }

    if (payment.status === "captured") {
      return {
        alreadyCaptured: true,
        orderId: order.id,
        orderNumber: order.orderNumber,
      };
    }

    // Money has moved but the order can't take it: record the capture and an
    // owed refund for staff instead of re-running the paid transition.
    const orderAlreadyPaid =
      order.paymentStatus === "paid" ||
      order.paymentStatus === "partially_refunded" ||
      order.paymentStatus === "refunded";
    if (orderAlreadyPaid || order.status === "cancelled") {
      const now = new Date();
      const capturedPaise = params.amountPaise ?? payment.amountPaise;
      const reason = orderAlreadyPaid
        ? "Duplicate payment captured for an already paid order"
        : "Payment captured after order was cancelled";

      log.warn(
        orderAlreadyPaid
          ? "razorpay.duplicate_capture"
          : "razorpay.capture_on_cancelled_order",
        {
          orderId: order.id,
          razorpayPaymentId: params.razorpayPaymentId,
          amountPaise: capturedPaise,
        },
      );

      await tx
        .update(payments)
        .set({
          status: "captured",
          razorpayPaymentId: params.razorpayPaymentId,
          razorpaySignature:
            params.razorpaySignature ?? payment.razorpaySignature,
          gatewayMethod: params.gatewayMethod ?? payment.gatewayMethod,
          utrReference: params.utrReference ?? payment.utrReference,
          gatewayFeePaise: params.gatewayFeePaise ?? payment.gatewayFeePaise,
          failureCode: orderAlreadyPaid
            ? DUPLICATE_CAPTURE_CODE
            : CAPTURED_AFTER_CANCEL_CODE,
          failureReason: reason,
          raw: params.rawPayload ?? payment.raw,
          capturedAt: now,
          updatedAt: now,
        })
        .where(eq(payments.id, payment.id));

      await tx.insert(refunds).values({
        orderId: order.id,
        paymentId: payment.id,
        amountPaise: capturedPaise,
        reason,
        status: "initiated",
      });

      return {
        alreadyCaptured: false,
        refundPending: true,
        orderId: order.id,
        orderNumber: order.orderNumber,
      };
    }

    if (
      params.amountPaise !== undefined &&
      params.amountPaise !== order.totalPaise
    ) {
      log.error("razorpay.amount_mismatch", {
        orderId: order.id,
        expectedPaise: order.totalPaise,
        receivedPaise: params.amountPaise,
        razorpayPaymentId: params.razorpayPaymentId,
      });

      await tx
        .update(payments)
        .set({
          failureCode: "AMOUNT_MISMATCH",
          failureReason: `Expected ${order.totalPaise} paise, received ${params.amountPaise} paise.`,
          raw: params.rawPayload ?? payment.raw,
          updatedAt: new Date(),
        })
        .where(eq(payments.id, payment.id));

      return {
        alreadyCaptured: false,
        amountMismatch: true,
        orderId: order.id,
        orderNumber: order.orderNumber,
      };
    }

    const now = new Date();

    await tx
      .update(payments)
      .set({
        status: "captured",
        razorpayPaymentId: params.razorpayPaymentId,
        razorpaySignature:
          params.razorpaySignature ?? payment.razorpaySignature,
        gatewayMethod: params.gatewayMethod ?? payment.gatewayMethod,
        utrReference: params.utrReference ?? payment.utrReference,
        gatewayFeePaise: params.gatewayFeePaise ?? payment.gatewayFeePaise,
        raw: params.rawPayload ?? payment.raw,
        capturedAt: now,
        updatedAt: now,
      })
      .where(eq(payments.id, payment.id));

    if (order.reservationExpiresAt !== null) {
      const items = await tx
        .select({
          variantId: orderItems.variantId,
          quantity: orderItems.quantity,
        })
        .from(orderItems)
        .where(eq(orderItems.orderId, order.id));

      await commitReservedStock(tx, items, {
        orderId: order.id,
        note: `Payment captured (${params.razorpayPaymentId})`,
      });
    }

    await tx
      .update(orders)
      .set({
        paymentStatus: "paid",
        reservationExpiresAt: null,
        updatedAt: now,
      })
      .where(eq(orders.id, order.id));

    const [notif] = await tx
      .insert(notifications)
      .values({
        userId: order.userId,
        type: "payment_success",
        title: `Payment confirmed for ${order.orderNumber}`,
        body: `We received your payment for order ${order.orderNumber}.`,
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

    return {
      alreadyCaptured: false,
      orderId: order.id,
      orderNumber: order.orderNumber,
    };
  });
}

export async function markPaymentFailed(params: {
  razorpayOrderId: string;
  razorpayPaymentId?: string | null;
  failureCode?: string | null;
  failureReason?: string | null;
  rawPayload?: Record<string, unknown>;
}): Promise<{ orderId: string; orderNumber: string } | null> {
  return db.transaction(async (tx) => {
    const [payment] = await tx
      .select()
      .from(payments)
      .where(eq(payments.razorpayOrderId, params.razorpayOrderId))
      .for("update")
      .limit(1);

    if (!payment) return null;
    if (payment.status === "captured") {
      const [ord] = await tx
        .select({ id: orders.id, orderNumber: orders.orderNumber })
        .from(orders)
        .where(eq(orders.id, payment.orderId))
        .limit(1);
      return ord ? { orderId: ord.id, orderNumber: ord.orderNumber } : null;
    }

    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, payment.orderId))
      .for("update")
      .limit(1);

    if (!order) return null;

    await tx
      .update(payments)
      .set({
        status: "failed",
        razorpayPaymentId: params.razorpayPaymentId ?? payment.razorpayPaymentId,
        failureCode: params.failureCode ?? payment.failureCode,
        failureReason: params.failureReason ?? payment.failureReason,
        raw: params.rawPayload ?? payment.raw,
        updatedAt: new Date(),
      })
      .where(eq(payments.id, payment.id));

    await tx
      .update(orders)
      .set({
        paymentStatus: "failed",
        updatedAt: new Date(),
      })
      .where(and(eq(orders.id, order.id), eq(orders.paymentStatus, "pending")));

    const [notif] = await tx
      .insert(notifications)
      .values({
        userId: order.userId,
        type: "payment_failed",
        title: `Payment failed for ${order.orderNumber}`,
        body:
          params.failureReason ??
          "Your online payment did not succeed. You can retry payment or switch to Cash on Delivery before your reservation expires.",
        href: `/checkout/success?order=${order.orderNumber}`,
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

/** Sets payments.refundedPaise/status from the payment's processed refunds. */
export async function syncPaymentRefundTotals(
  tx: DbOrTx,
  paymentId: string,
): Promise<void> {
  const [payment] = await tx
    .select({ id: payments.id, amountPaise: payments.amountPaise })
    .from(payments)
    .where(eq(payments.id, paymentId))
    .limit(1);
  if (!payment) return;

  const [row] = await tx
    .select({
      total: sql<number>`coalesce(sum(${refunds.amountPaise}), 0)::int`,
    })
    .from(refunds)
    .where(
      and(eq(refunds.paymentId, payment.id), eq(refunds.status, "processed")),
    );
  const refundedPaise = Number(row?.total ?? 0);
  if (refundedPaise <= 0) return;

  await tx
    .update(payments)
    .set({
      refundedPaise,
      status:
        refundedPaise >= payment.amountPaise ? "refunded" : "partially_refunded",
      updatedAt: new Date(),
    })
    .where(eq(payments.id, payment.id));
}

/**
 * Settles a refund reported by Razorpay. Refunds issued from the Razorpay
 * dashboard (or whose API response was lost) have no gateway id on our row yet,
 * so they are matched by payment + amount.
 */
export async function markRefundProcessed(params: {
  razorpayRefundId: string;
  razorpayPaymentId?: string | null;
  amountPaise?: number;
}): Promise<{ orderId: string; orderRefunded: boolean } | null> {
  let [candidate] = await db
    .select({ id: refunds.id, orderId: refunds.orderId })
    .from(refunds)
    .where(eq(refunds.razorpayRefundId, params.razorpayRefundId))
    .limit(1);

  if (!candidate && params.razorpayPaymentId) {
    [candidate] = await db
      .select({ id: refunds.id, orderId: refunds.orderId })
      .from(refunds)
      .innerJoin(payments, eq(refunds.paymentId, payments.id))
      .where(
        and(
          eq(payments.razorpayPaymentId, params.razorpayPaymentId),
          isNull(refunds.razorpayRefundId),
          inArray(refunds.status, ["initiated", "failed"]),
          params.amountPaise !== undefined
            ? eq(refunds.amountPaise, params.amountPaise)
            : undefined,
        ),
      )
      .orderBy(
        sql`case when ${refunds.status} = 'initiated' then 0 else 1 end`,
        asc(refunds.createdAt),
      )
      .limit(1);
  }

  if (!candidate) return null;
  const match = candidate;

  return db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, match.orderId))
      .for("update")
      .limit(1);
    const [refund] = await tx
      .select()
      .from(refunds)
      .where(eq(refunds.id, match.id))
      .for("update")
      .limit(1);

    if (!order || !refund) return null;
    if (refund.status === "processed") {
      return { orderId: order.id, orderRefunded: false };
    }

    const now = new Date();
    await tx
      .update(refunds)
      .set({
        status: "processed",
        razorpayRefundId: refund.razorpayRefundId ?? params.razorpayRefundId,
        processedAt: now,
        updatedAt: now,
      })
      .where(eq(refunds.id, refund.id));

    let duplicateCapture = false;
    if (refund.paymentId) {
      await syncPaymentRefundTotals(tx, refund.paymentId);
      const [payment] = await tx
        .select({ failureCode: payments.failureCode })
        .from(payments)
        .where(eq(payments.id, refund.paymentId))
        .limit(1);
      duplicateCapture = payment?.failureCode === DUPLICATE_CAPTURE_CODE;
    }

    if (duplicateCapture || order.status === "refunded") {
      return { orderId: order.id, orderRefunded: false };
    }

    const processedTotal = await sumOrderRefundsPaise(tx, order.id, [
      "processed",
    ]);

    if (
      order.status === "refund_initiated" &&
      processedTotal >= order.totalPaise
    ) {
      await transitionOrderStatusInTx(tx, {
        orderId: order.id,
        toStatus: "refunded",
        actorType: "gateway",
        note: `Refund processed (${params.razorpayRefundId})`,
      });
      return { orderId: order.id, orderRefunded: true };
    }

    if (order.paymentStatus === "paid") {
      await tx
        .update(orders)
        .set({ paymentStatus: "partially_refunded", updatedAt: now })
        .where(eq(orders.id, order.id));
    }

    return { orderId: order.id, orderRefunded: false };
  });
}

export async function markRefundFailed(params: {
  razorpayRefundId: string;
}): Promise<void> {
  await db
    .update(refunds)
    .set({ status: "failed", updatedAt: new Date() })
    .where(
      and(
        eq(refunds.razorpayRefundId, params.razorpayRefundId),
        eq(refunds.status, "initiated"),
      ),
    );
}

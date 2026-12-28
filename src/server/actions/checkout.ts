"use server";

import { and, asc, eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { action } from "@/server/action";
import { getSessionFromHeaders, requireUser } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { userAddresses } from "@/server/db/schema/auth";
import { cartItems, carts } from "@/server/db/schema/engagement";
import { orders } from "@/server/db/schema/orders";
import { payments } from "@/server/db/schema/payments";
import { AppError } from "@/server/errors";
import { getClientIpFromHeaders, hashIp } from "@/server/log";
import {
  markPaymentCaptured,
  markPaymentFailed,
  verifyPaymentSignature,
} from "@/server/payments/razorpay";
import { enforceRateLimit } from "@/server/rate-limit";
import { createUserAddress, updateUserAddress } from "@/server/services/addresses";
import {
  getCheckoutSuccessOrder,
  placeOrder,
  retryRazorpayPayment,
  switchOrderToCod,
} from "@/server/services/checkout";
import { quote } from "@/server/services/pricing";
import {
  checkoutAddressSchema,
  orderIdActionSchema,
  placeOrderSchema,
  updateCheckoutAddressSchema,
  verifyRazorpaySchema,
} from "@/server/validators/checkout";

const quoteCheckoutSchema = z
  .object({
    pincode: z
      .string()
      .trim()
      .regex(/^[1-9]\d{5}$/)
      .optional()
      .nullable(),
    couponCode: z
      .string()
      .trim()
      .max(40)
      .transform((v) => v.toUpperCase())
      .optional()
      .nullable(),
    buyNow: z
      .object({
        variantId: z.string().uuid(),
        quantity: z.number().int().min(1).max(20),
      })
      .strict()
      .optional()
      .nullable(),
  })
  .strict();

export const quoteCheckoutAction = action(
  quoteCheckoutSchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);

    let lines: Array<{
      variantId: string;
      quantity: number;
      expectedPricePaise?: number;
    }> = [];
    let effectiveCoupon = input.couponCode ?? null;

    if (input.buyNow) {
      lines = [
        { variantId: input.buyNow.variantId, quantity: input.buyNow.quantity },
      ];
    } else {
      const [cart] = await db
        .select()
        .from(carts)
        .where(eq(carts.userId, user.id))
        .limit(1);
      if (cart) {
        const items = await db
          .select({
            variantId: cartItems.variantId,
            quantity: cartItems.quantity,
            addedPricePaise: cartItems.addedPricePaise,
          })
          .from(cartItems)
          .where(eq(cartItems.cartId, cart.id))
          .orderBy(asc(cartItems.createdAt));
        lines = items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
          expectedPricePaise: i.addedPricePaise,
        }));
        effectiveCoupon = effectiveCoupon ?? cart.couponCode;
      }
    }

    return quote({
      lines,
      couponCode: effectiveCoupon,
      pincode: input.pincode,
      userId: user.id,
    });
  },
);

export const saveCheckoutAddressAction = action(
  checkoutAddressSchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);
    const saved = await createUserAddress(user.id, input);
    revalidatePath("/checkout");
    revalidatePath("/account/addresses");
    return saved;
  },
);

export const updateCheckoutAddressAction = action(
  updateCheckoutAddressSchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);
    const { addressId, ...rest } = input;
    const updated = await updateUserAddress(user.id, addressId, rest);
    revalidatePath("/checkout");
    revalidatePath("/account/addresses");
    return updated;
  },
);

export const placeOrderAction = action(placeOrderSchema, async (input) => {
  const hdrs = await headers();
  const sess = await getSessionFromHeaders(hdrs);
  if (!sess) {
    throw AppError.unauthenticated();
  }
  const ip = getClientIpFromHeaders(hdrs);
  await enforceRateLimit("checkout.place_order", `${sess.user.id}:${ip}`, {
    limit: 12,
    windowSeconds: 60,
  });

  if (input.addressId) {
    const [addr] = await db
      .select({ id: userAddresses.id })
      .from(userAddresses)
      .where(
        and(
          eq(userAddresses.id, input.addressId),
          eq(userAddresses.userId, sess.user.id),
        ),
      )
      .limit(1);
    if (!addr) {
      throw AppError.notFound("Selected address not found.");
    }
  }

  const outcome = await placeOrder(sess.user.id, input, {
    ipHash: hashIp(ip),
    userAgent: hdrs.get("user-agent"),
  });

  updateTag("products");
  updateTag("categories");
  updateTag("homepage");
  revalidatePath("/cart");
  revalidatePath("/checkout");
  return outcome;
});

export const verifyRazorpayPaymentAction = action(
  verifyRazorpaySchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);

    const [order] = await db
      .select({ id: orders.id, userId: orders.userId, orderNumber: orders.orderNumber })
      .from(orders)
      .where(eq(orders.id, input.orderId))
      .limit(1);

    if (!order) {
      throw AppError.notFound("Order not found.");
    }
    if (order.userId !== user.id) {
      throw AppError.forbidden("You do not own this order.");
    }

    const [payment] = await db
      .select({ id: payments.id })
      .from(payments)
      .where(
        and(
          eq(payments.orderId, order.id),
          eq(payments.razorpayOrderId, input.razorpayOrderId),
        ),
      )
      .limit(1);

    if (!payment) {
      throw AppError.validation("Payment gateway order does not match this order.");
    }

    const valid = verifyPaymentSignature({
      razorpayOrderId: input.razorpayOrderId,
      razorpayPaymentId: input.razorpayPaymentId,
      razorpaySignature: input.razorpaySignature,
    });

    if (!valid) {
      throw AppError.paymentFailed("Payment signature verification failed.");
    }

    const result = await markPaymentCaptured({
      razorpayOrderId: input.razorpayOrderId,
      razorpayPaymentId: input.razorpayPaymentId,
      razorpaySignature: input.razorpaySignature,
    });

    revalidatePath("/checkout/success");
    return result;
  },
);

const failPaymentSchema = z
  .object({
    orderId: z.string().uuid(),
    razorpayOrderId: z.string().min(1),
    failureCode: z.string().trim().max(80).optional(),
    // Shown back to the customer in notifications, so keep it short.
    failureReason: z
      .string()
      .trim()
      .max(1000)
      .transform((v) => v.slice(0, 200))
      .optional(),
  })
  .strict();

export const markRazorpayFailedClientAction = action(
  failPaymentSchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);

    const [order] = await db
      .select({ id: orders.id, userId: orders.userId })
      .from(orders)
      .where(eq(orders.id, input.orderId))
      .limit(1);

    if (!order || order.userId !== user.id) {
      throw AppError.forbidden("Order not accessible.");
    }

    const [payment] = await db
      .select({ id: payments.id })
      .from(payments)
      .where(
        and(
          eq(payments.orderId, order.id),
          eq(payments.razorpayOrderId, input.razorpayOrderId),
        ),
      )
      .limit(1);

    if (!payment) {
      throw AppError.validation("Payment gateway order does not match this order.");
    }

    await markPaymentFailed({
      razorpayOrderId: input.razorpayOrderId,
      failureCode: input.failureCode,
      failureReason: input.failureReason,
    });

    return { recorded: true };
  },
);

export const retryRazorpayPaymentAction = action(
  orderIdActionSchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);
    return retryRazorpayPayment(user.id, input.orderId);
  },
);

export const switchOrderToCodAction = action(
  orderIdActionSchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);
    const res = await switchOrderToCod(user.id, input.orderId);
    revalidatePath("/checkout/success");
    return res;
  },
);

const pollSuccessSchema = z
  .object({
    orderNumber: z.string().trim().min(4).max(40),
  })
  .strict();

export const pollCheckoutSuccessAction = action(
  pollSuccessSchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);
    const order = await getCheckoutSuccessOrder(user.id, input.orderNumber);
    if (!order) {
      throw AppError.notFound("Order not found.");
    }
    return {
      orderNumber: order.orderNumber,
      status: order.status,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
    };
  },
);

"use server";

import { eq } from "drizzle-orm";
import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { auth } from "@/server/auth/auth";
import { getSessionFromHeaders, requireUser } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { orders } from "@/server/db/schema/orders";
import { AppError } from "@/server/errors";
import { getClientIpFromHeaders, hashIp } from "@/server/log";
import { enforceRateLimit } from "@/server/rate-limit";
import { updateCustomerProfile } from "@/server/services/account-orders";
import {
  createUserAddress,
  deleteUserAddress,
  setDefaultUserAddress,
  updateUserAddress,
} from "@/server/services/addresses";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/server/services/notifications";
import { transitionOrderStatus } from "@/server/services/order-status";
import {
  addressIdSchema,
  cancelCustomerOrderSchema,
  changePasswordSchema,
  emptyAccountActionSchema,
  markNotificationReadSchema,
  requestReturnOrderSchema,
  updateProfileSchema,
} from "@/server/validators/account";
import { checkoutAddressSchema, updateCheckoutAddressSchema } from "@/server/validators/checkout";

export const updateProfileAction = action(
  updateProfileSchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);
    const ip = getClientIpFromHeaders(hdrs);
    await enforceRateLimit("account.update_profile", `${user.id}:${ip}`, {
      limit: 20,
      windowSeconds: 60,
    });

    const updated = await updateCustomerProfile(user.id, input);
    revalidatePath("/account");
    revalidatePath("/account/profile");
    return updated;
  },
);

export const changePasswordAction = action(
  changePasswordSchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);
    const ip = getClientIpFromHeaders(hdrs);
    await enforceRateLimit("account.change_password", `${user.id}:${ip}`, {
      limit: 10,
      windowSeconds: 600,
    });

    try {
      await auth.api.changePassword({
        body: {
          currentPassword: input.currentPassword,
          newPassword: input.newPassword,
          revokeOtherSessions: true,
        },
        headers: hdrs,
      });
    } catch (error) {
      const errObj = error as {
        body?: { code?: string; message?: string };
        message?: string;
      };
      const code = errObj?.body?.code;
      const message =
        errObj?.body?.message ??
        (error instanceof Error ? error.message : "Could not update password.");
      if (
        code === "INVALID_PASSWORD" ||
        message.toLowerCase().includes("invalid password")
      ) {
        throw AppError.validation("Current password is incorrect.", {
          currentPassword: ["Current password is incorrect."],
        });
      }
      throw AppError.validation(message);
    }

    return { updated: true };
  },
);

export const saveAddressAction = action(
  checkoutAddressSchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);
    const ip = getClientIpFromHeaders(hdrs);
    await enforceRateLimit("account.save_address", `${user.id}:${ip}`, {
      limit: 20,
      windowSeconds: 60,
    });

    const saved = await createUserAddress(user.id, input);
    revalidatePath("/account");
    revalidatePath("/account/addresses");
    revalidatePath("/checkout");
    return saved;
  },
);

export const updateAddressAction = action(
  updateCheckoutAddressSchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);
    const ip = getClientIpFromHeaders(hdrs);
    await enforceRateLimit("account.save_address", `${user.id}:${ip}`, {
      limit: 20,
      windowSeconds: 60,
    });

    const { addressId, ...rest } = input;
    const updated = await updateUserAddress(user.id, addressId, rest);
    revalidatePath("/account");
    revalidatePath("/account/addresses");
    revalidatePath("/checkout");
    return updated;
  },
);

export const deleteAddressAction = action(addressIdSchema, async (input) => {
  const hdrs = await headers();
  const user = await requireUser(hdrs);
  await deleteUserAddress(user.id, input.addressId);
  revalidatePath("/account");
  revalidatePath("/account/addresses");
  revalidatePath("/checkout");
  return { deleted: true, addressId: input.addressId };
});

export const setDefaultAddressAction = action(
  addressIdSchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);
    await setDefaultUserAddress(user.id, input.addressId);
    revalidatePath("/account");
    revalidatePath("/account/addresses");
    revalidatePath("/checkout");
    return { updated: true, addressId: input.addressId };
  },
);

export const cancelCustomerOrderAction = action(
  cancelCustomerOrderSchema,
  async (input) => {
    const hdrs = await headers();
    const sess = await getSessionFromHeaders(hdrs);
    if (!sess) {
      throw AppError.unauthenticated();
    }

    const ip = getClientIpFromHeaders(hdrs);
    await enforceRateLimit("account.cancel_order", `${sess.user.id}:${ip}`, {
      limit: 12,
      windowSeconds: 300,
    });

    const [order] = await db
      .select({
        id: orders.id,
        userId: orders.userId,
        status: orders.status,
        paymentMethod: orders.paymentMethod,
        paymentStatus: orders.paymentStatus,
      })
      .from(orders)
      .where(eq(orders.id, input.orderId))
      .limit(1);

    if (!order || order.userId !== sess.user.id) {
      throw AppError.notFound("Order not found.");
    }

    const isDirectCancel =
      order.status === "placed" &&
      order.paymentMethod === "cod" &&
      order.paymentStatus !== "paid";

    const trimmedReason = input.reason.trim();
    if (!isDirectCancel && trimmedReason.length < 5) {
      throw AppError.validation(
        "Please provide a reason for requesting cancellation (at least 5 characters).",
        {
          reason: ["Please provide a reason (at least 5 characters)."],
        },
      );
    }

    const res = await transitionOrderStatus({
      orderId: order.id,
      toStatus: isDirectCancel ? "cancelled" : "cancellation_requested",
      actorType: "customer",
      actorUserId: sess.user.id,
      note:
        trimmedReason ||
        "Cancelled directly by customer before confirmation.",
      auditActor: {
        user: { id: sess.user.id },
        ipHash: hashIp(ip),
        userAgent: hdrs.get("user-agent"),
      },
    });

    if (isDirectCancel) {
      updateTag("products");
      updateTag("categories");
      updateTag("homepage");
    }
    revalidatePath("/account");
    revalidatePath("/account/orders");
    revalidatePath(`/account/orders/${order.id}`);
    revalidatePath("/account/notifications");
    return {
      orderId: res.orderId,
      orderNumber: res.orderNumber,
      status: res.toStatus,
    };
  },
);

export const requestReturnOrderAction = action(
  requestReturnOrderSchema,
  async (input) => {
    const hdrs = await headers();
    const sess = await getSessionFromHeaders(hdrs);
    if (!sess) {
      throw AppError.unauthenticated();
    }

    const ip = getClientIpFromHeaders(hdrs);
    await enforceRateLimit("account.return_order", `${sess.user.id}:${ip}`, {
      limit: 12,
      windowSeconds: 300,
    });

    const [order] = await db
      .select({
        id: orders.id,
        userId: orders.userId,
      })
      .from(orders)
      .where(eq(orders.id, input.orderId))
      .limit(1);

    if (!order || order.userId !== sess.user.id) {
      throw AppError.notFound("Order not found.");
    }

    const res = await transitionOrderStatus({
      orderId: order.id,
      toStatus: "return_requested",
      actorType: "customer",
      actorUserId: sess.user.id,
      note: input.reason.trim(),
      auditActor: {
        user: { id: sess.user.id },
        ipHash: hashIp(ip),
        userAgent: hdrs.get("user-agent"),
      },
    });

    revalidatePath("/account");
    revalidatePath("/account/orders");
    revalidatePath(`/account/orders/${order.id}`);
    revalidatePath("/account/notifications");
    return {
      orderId: res.orderId,
      orderNumber: res.orderNumber,
      status: res.toStatus,
    };
  },
);

export const markNotificationReadAction = action(
  markNotificationReadSchema,
  async (input) => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);
    await markNotificationRead(user.id, input.notificationId);
    revalidatePath("/account");
    revalidatePath("/account/notifications");
    return { read: true, notificationId: input.notificationId };
  },
);

export const markAllNotificationsReadAction = action(
  emptyAccountActionSchema,
  async () => {
    const hdrs = await headers();
    const user = await requireUser(hdrs);
    await markAllNotificationsRead(user.id);
    revalidatePath("/account");
    revalidatePath("/account/notifications");
    return { readAll: true };
  },
);

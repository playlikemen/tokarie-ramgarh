import "server-only";
import { and, desc, eq, ne } from "drizzle-orm";
import { db, type DbTransaction } from "@/server/db/client";
import {
  notificationDeliveries,
  notifications,
} from "@/server/db/schema/notifications";
import {
  orderItems,
  orderStatusHistory,
  orders,
} from "@/server/db/schema/orders";
import { payments, refunds } from "@/server/db/schema/payments";
import { AppError } from "@/server/errors";
import { audit, type AuditActorContext } from "./audit";
import { releaseOrderCouponRedemption } from "./coupons";
import {
  releaseReservedStock,
  restoreCommittedStock,
} from "./inventory";
import { getDeliverySettings } from "./settings";
import { dispatchPendingNotifications } from "./notifications";

export type OrderStatus = (typeof orders.$inferSelect)["status"];
export type ActorType = "customer" | "staff" | "system" | "gateway";

interface TransitionRule {
  to: OrderStatus;
  actors: ActorType[];
}

export const ORDER_TRANSITIONS: Record<OrderStatus, TransitionRule[]> = {
  placed: [
    { to: "confirmed", actors: ["staff"] },
    { to: "cancellation_requested", actors: ["customer"] },
    { to: "cancelled", actors: ["customer", "staff", "system"] },
  ],
  confirmed: [
    { to: "processing", actors: ["staff"] },
    { to: "cancellation_requested", actors: ["customer"] },
    { to: "cancelled", actors: ["staff"] },
  ],
  processing: [
    { to: "packed", actors: ["staff"] },
    { to: "cancellation_requested", actors: ["customer"] },
    { to: "cancelled", actors: ["staff"] },
  ],
  packed: [
    { to: "shipped", actors: ["staff"] },
    { to: "cancelled", actors: ["staff"] },
  ],
  shipped: [{ to: "out_for_delivery", actors: ["staff"] }],
  out_for_delivery: [{ to: "delivered", actors: ["staff"] }],
  delivered: [{ to: "return_requested", actors: ["customer"] }],
  cancellation_requested: [
    { to: "cancelled", actors: ["staff"] },
    { to: "placed", actors: ["staff"] },
    { to: "confirmed", actors: ["staff"] },
    { to: "processing", actors: ["staff"] },
  ],
  cancelled: [{ to: "refund_initiated", actors: ["staff"] }],
  return_requested: [
    { to: "returned", actors: ["staff"] },
    { to: "delivered", actors: ["staff"] },
  ],
  returned: [{ to: "refund_initiated", actors: ["staff"] }],
  refund_initiated: [{ to: "refunded", actors: ["staff", "system", "gateway"] }],
  refunded: [],
};

const PRE_SHIP_STATUSES = new Set<OrderStatus>([
  "placed",
  "confirmed",
  "processing",
  "packed",
  "cancellation_requested",
]);

function mapStatusToNotificationType(
  status: OrderStatus,
): (typeof notifications.$inferInsert)["type"] {
  switch (status) {
    case "placed":
      return "order_placed";
    case "confirmed":
      return "order_confirmed";
    case "packed":
      return "order_packed";
    case "shipped":
      return "order_shipped";
    case "out_for_delivery":
      return "order_out_for_delivery";
    case "delivered":
      return "order_delivered";
    case "cancelled":
    case "cancellation_requested":
      return "order_cancelled";
    case "return_requested":
    case "returned":
      return "return_update";
    case "refund_initiated":
      return "refund_initiated";
    case "refunded":
      return "refund_completed";
    default:
      return "system";
  }
}

export interface TransitionOrderInput {
  orderId: string;
  toStatus: OrderStatus;
  actorType: ActorType;
  actorUserId?: string | null;
  note?: string;
  internalNote?: string;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  expectedDeliveryDate?: string;
  auditActor?: AuditActorContext;
}

export async function transitionOrderStatusInTx(
  tx: DbTransaction,
  input: TransitionOrderInput,
): Promise<{
  orderId: string;
  orderNumber: string;
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  skipped?: boolean;
}> {
  const [order] = await tx
    .select()
    .from(orders)
    .where(eq(orders.id, input.orderId))
    .for("update")
    .limit(1);

  if (!order) {
    throw AppError.notFound("Order not found.");
  }

  const fromStatus = order.status;

  // The expiry cron selects candidates without a lock; a payment may have been
  // captured (or the order switched to COD) before this row lock was taken.
  if (input.actorType === "system" && input.toStatus === "cancelled") {
    const stillExpiredUnpaid =
      fromStatus === "placed" &&
      order.paymentMethod === "razorpay" &&
      (order.paymentStatus === "pending" || order.paymentStatus === "failed") &&
      order.reservationExpiresAt !== null &&
      order.reservationExpiresAt < new Date();
    if (!stillExpiredUnpaid) {
      return {
        orderId: order.id,
        orderNumber: order.orderNumber,
        fromStatus,
        toStatus: fromStatus,
        skipped: true,
      };
    }
  }


  if (fromStatus === input.toStatus) {
    throw AppError.conflict(`Order is already ${input.toStatus}.`);
  }

  const allowed = ORDER_TRANSITIONS[fromStatus] ?? [];
  const rule = allowed.find(
    (r) => r.to === input.toStatus && r.actors.includes(input.actorType),
  );
  if (!rule) {
    throw AppError.validation(
      `Cannot transition order from "${fromStatus}" to "${input.toStatus}" as ${input.actorType}.`,
    );
  }

  // Enforce ownership for customer transitions
  if (
    input.actorType === "customer" &&
    (!input.actorUserId || order.userId !== input.actorUserId)
  ) {
    throw AppError.forbidden("You cannot modify this order.");
  }

  if (
    input.toStatus === "confirmed" &&
    order.paymentMethod === "razorpay" &&
    order.paymentStatus !== "paid"
  ) {
    throw AppError.validation(
      "Online-payment orders can only be confirmed after payment is received.",
    );
  }

  // Customer direct cancellation only allowed when placed + unpaid COD
  if (input.actorType === "customer" && input.toStatus === "cancelled") {
    if (
      fromStatus !== "placed" ||
      order.paymentMethod !== "cod" ||
      order.paymentStatus === "paid"
    ) {
      throw AppError.validation(
        "Direct cancellation is only available for unpaid Cash on Delivery orders before confirmation. Submit a cancellation request instead.",
      );
    }
  }

  // Customer return request window check
  if (input.toStatus === "return_requested") {
    const settings = await getDeliverySettings(tx);
    if (!order.deliveredAt) {
      throw AppError.validation("Delivered timestamp is missing for this order.");
    }
    const deadlineMs =
      order.deliveredAt.getTime() +
      settings.returnWindowDays * 24 * 60 * 60 * 1000;
    if (Date.now() > deadlineMs) {
      throw AppError.validation(
        `Return window of ${settings.returnWindowDays} days has passed.`,
      );
    }
  }

  // Rejecting cancellation_requested must restore a valid prior status
  if (
    fromStatus === "cancellation_requested" &&
    input.toStatus !== "cancelled"
  ) {
    const [prior] = await tx
      .select({ fromStatus: orderStatusHistory.fromStatus })
      .from(orderStatusHistory)
      .where(
        and(
          eq(orderStatusHistory.orderId, order.id),
          eq(orderStatusHistory.toStatus, "cancellation_requested"),
        ),
      )
      .orderBy(desc(orderStatusHistory.createdAt))
      .limit(1);

    if (prior?.fromStatus && prior.fromStatus !== input.toStatus) {
      throw AppError.validation(
        `Rejecting cancellation must return order to "${prior.fromStatus}".`,
      );
    }
  }

  const now = new Date();
  const patch: Partial<typeof orders.$inferInsert> = {
    status: input.toStatus,
    updatedAt: now,
  };

  if (input.courierName !== undefined) patch.courierName = input.courierName;
  if (input.trackingNumber !== undefined) patch.trackingNumber = input.trackingNumber;
  if (input.trackingUrl !== undefined) patch.trackingUrl = input.trackingUrl;
  if (input.expectedDeliveryDate !== undefined) {
    patch.expectedDeliveryDate = input.expectedDeliveryDate;
  }

  // Side effects per destination state
  const items = await tx
    .select({
      variantId: orderItems.variantId,
      quantity: orderItems.quantity,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));

  if (input.toStatus === "cancelled") {
    patch.cancelledAt = now;
    patch.cancelReason = input.note ?? order.cancelReason ?? null;
    patch.reservationExpiresAt = null;

    if (order.paymentMethod === "razorpay" && order.paymentStatus !== "paid") {
      await releaseReservedStock(tx, items, {
        orderId: order.id,
        actorUserId: input.actorUserId,
        note: input.note ?? "Order cancelled",
      });
    } else if (PRE_SHIP_STATUSES.has(fromStatus)) {
      await restoreCommittedStock(tx, items, {
        orderId: order.id,
        actorUserId: input.actorUserId,
        reason: "order_cancelled",
        note: input.note ?? "Order cancelled before shipping",
      });
    }

    if (PRE_SHIP_STATUSES.has(fromStatus)) {
      await releaseOrderCouponRedemption(order.id, tx);
    }
  }

  if (input.toStatus === "returned") {
    await restoreCommittedStock(tx, items, {
      orderId: order.id,
      actorUserId: input.actorUserId,
      reason: "return",
      note: input.note ?? "Returned items restocked",
    });
  }

  if (input.toStatus === "delivered") {
    patch.deliveredAt = now;
    if (order.paymentMethod === "cod" && order.paymentStatus !== "paid") {
      patch.paymentStatus = "paid";
    }
  }

  if (input.toStatus === "refund_initiated") {
    if (
      order.paymentStatus !== "paid" &&
      order.paymentStatus !== "partially_refunded"
    ) {
      throw AppError.validation(
        "Refund can only be initiated for paid orders.",
      );
    }

    const [existingRefund] = await tx
      .select({ id: refunds.id })
      .from(refunds)
      .where(
        and(eq(refunds.orderId, order.id), ne(refunds.status, "failed")),
      )
      .limit(1);

    if (!existingRefund) {
      const [capturedPayment] = await tx
        .select({ id: payments.id })
        .from(payments)
        .where(
          and(eq(payments.orderId, order.id), eq(payments.status, "captured")),
        )
        .limit(1);

      await tx.insert(refunds).values({
        orderId: order.id,
        paymentId: capturedPayment?.id ?? null,
        amountPaise: order.totalPaise,
        reason:
          input.note ??
          (order.paymentMethod === "cod"
            ? "Manual COD refund initiated"
            : "Online refund initiated"),
        status: "initiated",
        initiatedBy: input.actorUserId ?? null,
      });
    }
  }

  // Refund rows are settled individually by refundAdminOrder / the refund webhook.
  if (input.toStatus === "refunded") {
    patch.paymentStatus = "refunded";
  }

  await tx.update(orders).set(patch).where(eq(orders.id, order.id));

  await tx.insert(orderStatusHistory).values({
    orderId: order.id,
    fromStatus,
    toStatus: input.toStatus,
    note: input.note ?? null,
    internalNote: input.internalNote ?? null,
    actorUserId: input.actorUserId ?? null,
    actorType: input.actorType,
  });

  const [notif] = await tx
    .insert(notifications)
    .values({
      userId: order.userId,
      type: mapStatusToNotificationType(input.toStatus),
      title: `Order ${order.orderNumber} updated`,
      body:
        input.note ??
        `Your order status changed to ${input.toStatus.replaceAll("_", " ")}.`,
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

  if (input.auditActor) {
    await audit(tx, input.auditActor, {
      action: "order.status.transition",
      entityType: "order",
      entityId: order.id,
      before: { status: fromStatus, paymentStatus: order.paymentStatus },
      after: {
        status: input.toStatus,
        paymentStatus: patch.paymentStatus ?? order.paymentStatus,
      },
    });
  }

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    fromStatus,
    toStatus: input.toStatus,
  };
}

export async function transitionOrderStatus(
  input: TransitionOrderInput,
  opts: { dispatchLimit?: number } = {},
) {
  const res = await db.transaction((tx) => transitionOrderStatusInTx(tx, input));
  const dispatchLimit = opts.dispatchLimit ?? 2;
  if (!res.skipped && dispatchLimit > 0) {
    try {
      await dispatchPendingNotifications(dispatchLimit);
    } catch {
      // Delivery failure never rolls back a committed status transition
    }
  }
  return res;
}

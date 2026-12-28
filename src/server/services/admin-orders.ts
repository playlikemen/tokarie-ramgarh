import "server-only";
import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
  lte,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { env } from "@/env";
import { toCsvRow } from "@/lib/csv";
import { features } from "@/server/config";
import type { StaffContext } from "@/server/auth/guards";
import { db, type DbTransaction } from "@/server/db/client";
import { user as userTable } from "@/server/db/schema/auth";
import { sellers } from "@/server/db/schema/catalog";
import {
  orderItems,
  orderStatusHistory,
  orders,
  type ShippingAddressSnapshot,
} from "@/server/db/schema/orders";
import { payments, refunds } from "@/server/db/schema/payments";
import { AppError } from "@/server/errors";
import { log } from "@/server/log";
import {
  DUPLICATE_CAPTURE_CODE,
  sumOrderRefundsPaise,
  syncPaymentRefundTotals,
} from "@/server/payments/razorpay";
import { can } from "@/server/rbac/can";
import { audit } from "@/server/services/audit";
import { dispatchPendingNotifications } from "@/server/services/notifications";
import {
  ORDER_TRANSITIONS,
  transitionOrderStatusInTx,
  type OrderStatus,
} from "@/server/services/order-status";
import {
  adminOrderListQuerySchema,
  type AdminOrderListQuery,
  type BulkMarkPackedInput,
  type ReconcilePaymentInput,
  type RefundOrderInput,
  type TransitionAdminOrderStatusInput,
  type UpdateOrderNotesInput,
  type UpdateOrderShippingInput,
} from "@/server/validators/admin-orders";

/** Reached only through refundAdminOrder and the Razorpay refund webhook. */
const REFUND_ONLY_STATUSES = new Set<OrderStatus>(["refund_initiated", "refunded"]);

export function maskEmail(email: string): string {
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0) return "***";
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

export function maskPhone(phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 4) return "*".repeat(trimmed.length);
  return `${"*".repeat(Math.max(6, trimmed.length - 4))}${trimmed.slice(-4)}`;
}

export function maskShippingAddressSnapshot(
  addr: ShippingAddressSnapshot,
): ShippingAddressSnapshot {
  return {
    ...addr,
    phone: maskPhone(addr.phone),
    line1: "***",
    line2: addr.line2 ? "***" : null,
    landmark: addr.landmark ? "***" : null,
  };
}

function buildOrderFilters(
  ctx: StaffContext,
  query: AdminOrderListQuery,
): SQL | undefined {
  const conditions: SQL[] = [];
  const canReadPii = can(ctx, "customers.read_pii");

  if (query.q && query.q.length > 0) {
    const pattern = `%${query.q}%`;
    if (canReadPii) {
      const searchCond = or(
        ilike(orders.orderNumber, pattern),
        ilike(orders.contactName, pattern),
        ilike(orders.contactEmail, pattern),
        ilike(orders.contactPhone, pattern),
      );
      if (searchCond) conditions.push(searchCond);
    } else {
      const searchCond = or(
        ilike(orders.orderNumber, pattern),
        ilike(orders.contactName, pattern),
      );
      if (searchCond) conditions.push(searchCond);
    }
  }

  if (query.status && query.status !== "all") {
    conditions.push(eq(orders.status, query.status));
  }
  if (query.paymentStatus && query.paymentStatus !== "all") {
    conditions.push(eq(orders.paymentStatus, query.paymentStatus));
  }
  if (query.paymentMethod && query.paymentMethod !== "all") {
    conditions.push(eq(orders.paymentMethod, query.paymentMethod));
  }
  if (query.customerId) {
    conditions.push(eq(orders.userId, query.customerId));
  }
  if (query.from) {
    conditions.push(gte(orders.placedAt, new Date(`${query.from}T00:00:00.000Z`)));
  }
  if (query.to) {
    conditions.push(lte(orders.placedAt, new Date(`${query.to}T23:59:59.999Z`)));
  }
  if (query.ids && query.ids.length > 0) {
    conditions.push(inArray(orders.id, query.ids));
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}

function resolveOrderSort(
  sort: AdminOrderListQuery["sort"],
  sortDir: AdminOrderListQuery["sortDir"],
) {
  const dir = sortDir === "asc" ? asc : desc;
  switch (sort) {
    case "totalPaise":
      return dir(orders.totalPaise);
    case "orderNumber":
      return dir(orders.orderNumber);
    case "status":
      return dir(orders.status);
    case "placedAt":
    default:
      return dir(orders.placedAt);
  }
}

export interface AdminOrderListRow {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  paymentMethod: "cod" | "razorpay";
  paymentStatus:
    | "unpaid"
    | "pending"
    | "paid"
    | "failed"
    | "refunded"
    | "partially_refunded";
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  pincode: string;
  city: string;
  itemCount: number;
  totalPaise: number;
  placedAt: Date;
}

export async function listAdminOrders(
  ctx: StaffContext,
  rawQuery: Partial<AdminOrderListQuery>,
) {
  assertCanOrderRead(ctx);
  const query = adminOrderListQuerySchema.parse(rawQuery);
  const where = buildOrderFilters(ctx, query);
  const canReadPii = can(ctx, "customers.read_pii");
  const orderBy = resolveOrderSort(query.sort, query.sortDir);

  const [countRow] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(orders)
    .where(where);

  const total = countRow?.total ?? 0;
  const offset = (query.page - 1) * query.pageSize;

  const rows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      userId: orders.userId,
      status: orders.status,
      paymentMethod: orders.paymentMethod,
      paymentStatus: orders.paymentStatus,
      contactName: orders.contactName,
      contactEmail: orders.contactEmail,
      contactPhone: orders.contactPhone,
      shippingAddress: orders.shippingAddress,
      totalPaise: orders.totalPaise,
      placedAt: orders.placedAt,
      itemCount: sql<number>`coalesce((select sum(oi.quantity)::int from order_items oi where oi.order_id = ${orders.id}), 0)`,
    })
    .from(orders)
    .where(where)
    .orderBy(orderBy, desc(orders.createdAt))
    .limit(query.pageSize)
    .offset(offset);

  const mapped: AdminOrderListRow[] = rows.map((row) => ({
    id: row.id,
    orderNumber: row.orderNumber,
    userId: row.userId,
    status: row.status,
    paymentMethod: row.paymentMethod,
    paymentStatus: row.paymentStatus,
    contactName: row.contactName,
    contactEmail: canReadPii ? row.contactEmail : maskEmail(row.contactEmail),
    contactPhone: canReadPii ? row.contactPhone : maskPhone(row.contactPhone),
    pincode: row.shippingAddress.pincode,
    city: row.shippingAddress.city,
    itemCount: row.itemCount,
    totalPaise: row.totalPaise,
    placedAt: row.placedAt,
  }));

  return {
    rows: mapped,
    total,
    page: query.page,
    pageSize: query.pageSize,
    canReadPii,
    canUpdateStatus: can(ctx, "orders.update_status"),
    canExport: can(ctx, "orders.export"),
    canReadCustomers: can(ctx, "customers.read"),
  };
}

function assertCanOrderRead(ctx: StaffContext) {
  if (!can(ctx, "orders.read")) {
    throw AppError.forbidden("Missing required permission: orders.read");
  }
}

export async function getAdminOrderDetail(ctx: StaffContext, orderId: string) {
  assertCanOrderRead(ctx);
  const canReadPii = can(ctx, "customers.read_pii");

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) {
    throw AppError.notFound("Order not found.");
  }

  const [customerRow] = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      phone: userTable.phone,
      status: userTable.status,
    })
    .from(userTable)
    .where(eq(userTable.id, order.userId))
    .limit(1);

  const items = await db
    .select({
      id: orderItems.id,
      productId: orderItems.productId,
      variantId: orderItems.variantId,
      sellerId: orderItems.sellerId,
      sellerName: sellers.businessName,
      sellerSlug: sellers.slug,
      productName: orderItems.productName,
      variantName: orderItems.variantName,
      sku: orderItems.sku,
      imageUrl: orderItems.imageUrl,
      unitPricePaise: orderItems.unitPricePaise,
      unitMrpPaise: orderItems.unitMrpPaise,
      quantity: orderItems.quantity,
      lineDiscountPaise: orderItems.lineDiscountPaise,
      lineTotalPaise: orderItems.lineTotalPaise,
    })
    .from(orderItems)
    .leftJoin(sellers, eq(orderItems.sellerId, sellers.id))
    .where(eq(orderItems.orderId, order.id))
    .orderBy(asc(orderItems.createdAt));

  const paymentRows = await db
    .select()
    .from(payments)
    .where(eq(payments.orderId, order.id))
    .orderBy(desc(payments.createdAt));

  const refundRows = await db
    .select({
      id: refunds.id,
      paymentId: refunds.paymentId,
      amountPaise: refunds.amountPaise,
      reason: refunds.reason,
      status: refunds.status,
      razorpayRefundId: refunds.razorpayRefundId,
      initiatedBy: refunds.initiatedBy,
      initiatorName: userTable.name,
      processedAt: refunds.processedAt,
      createdAt: refunds.createdAt,
    })
    .from(refunds)
    .leftJoin(userTable, eq(refunds.initiatedBy, userTable.id))
    .where(eq(refunds.orderId, order.id))
    .orderBy(desc(refunds.createdAt));

  const historyRows = await db
    .select({
      id: orderStatusHistory.id,
      fromStatus: orderStatusHistory.fromStatus,
      toStatus: orderStatusHistory.toStatus,
      note: orderStatusHistory.note,
      internalNote: orderStatusHistory.internalNote,
      actorUserId: orderStatusHistory.actorUserId,
      actorUserName: userTable.name,
      actorType: orderStatusHistory.actorType,
      createdAt: orderStatusHistory.createdAt,
    })
    .from(orderStatusHistory)
    .leftJoin(userTable, eq(orderStatusHistory.actorUserId, userTable.id))
    .where(eq(orderStatusHistory.orderId, order.id))
    .orderBy(asc(orderStatusHistory.createdAt));

  let allowedTransitions: OrderStatus[] = (ORDER_TRANSITIONS[order.status] ?? [])
    .filter(
      (rule) =>
        rule.actors.includes("staff") && !REFUND_ONLY_STATUSES.has(rule.to),
    )
    .map((rule) => rule.to);

  if (order.status === "cancellation_requested") {
    const priorCancelReq = [...historyRows]
      .reverse()
      .find((h) => h.toStatus === "cancellation_requested");
    if (priorCancelReq?.fromStatus) {
      allowedTransitions = allowedTransitions.filter(
        (target) =>
          target === "cancelled" || target === priorCancelReq.fromStatus,
      );
    }
  }

  const duplicatePaymentIds = new Set(
    paymentRows
      .filter((p) => p.failureCode === DUPLICATE_CAPTURE_CODE)
      .map((p) => p.id),
  );
  const refundedTotalPaise = refundRows
    .filter(
      (r) =>
        r.status !== "failed" &&
        !(r.paymentId && duplicatePaymentIds.has(r.paymentId)),
    )
    .reduce((sum, r) => sum + r.amountPaise, 0);
  const remainingRefundablePaise = Math.max(
    0,
    order.totalPaise - refundedTotalPaise,
  );

  return {
    order: {
      ...order,
      contactEmail: canReadPii
        ? order.contactEmail
        : maskEmail(order.contactEmail),
      contactPhone: canReadPii
        ? order.contactPhone
        : maskPhone(order.contactPhone),
      shippingAddress: canReadPii
        ? order.shippingAddress
        : maskShippingAddressSnapshot(order.shippingAddress),
    },
    customer: customerRow
      ? {
          id: customerRow.id,
          name: customerRow.name,
          email: canReadPii
            ? customerRow.email
            : maskEmail(customerRow.email),
          phone: customerRow.phone
            ? canReadPii
              ? customerRow.phone
              : maskPhone(customerRow.phone)
            : null,
          status: customerRow.status,
        }
      : null,
    items,
    payments: paymentRows.map((p) => ({
      id: p.id,
      method: p.method,
      status: p.status,
      amountPaise: p.amountPaise,
      currency: p.currency,
      razorpayOrderId: p.razorpayOrderId,
      razorpayPaymentId: p.razorpayPaymentId,
      gatewayMethod: p.gatewayMethod,
      utrReference: p.utrReference,
      gatewayFeePaise: p.gatewayFeePaise,
      settlementStatus: p.settlementStatus,
      settlementReference: p.settlementReference,
      settledAt: p.settledAt,
      reconciliationNotes: p.reconciliationNotes,
      failureCode: p.failureCode,
      failureReason: p.failureReason,
      capturedAt: p.capturedAt,
      refundedPaise: p.refundedPaise,
      createdAt: p.createdAt,
    })),
    refunds: refundRows,
    history: historyRows.map((h) => ({
      id: h.id,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      note: h.note,
      internalNote: h.internalNote,
      actorType: h.actorType,
      actorName: h.actorUserName ?? h.actorType,
      createdAt: h.createdAt,
    })),
    allowedTransitions,
    refundedTotalPaise,
    remainingRefundablePaise,
    permissions: {
      canReadPii,
      canUpdateStatus: can(ctx, "orders.update_status"),
      canEditShipping: can(ctx, "orders.edit_shipping"),
      canRefund: can(ctx, "orders.refund"),
      canReadCustomers: can(ctx, "customers.read"),
    },
  };
}

export async function transitionAdminOrderStatus(
  ctx: StaffContext,
  input: TransitionAdminOrderStatusInput,
) {
  if (!can(ctx, "orders.update_status")) {
    throw AppError.forbidden(
      "Missing required permission: orders.update_status",
    );
  }

  if (REFUND_ONLY_STATUSES.has(input.toStatus)) {
    throw AppError.validation(
      "Refund statuses can't be set manually. Use the Refund action instead.",
    );
  }

  const res = await db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: orders.id, status: orders.status })
      .from(orders)
      .where(eq(orders.id, input.orderId))
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Order not found.");
    }

    const isRejectingRequest =
      (existing.status === "cancellation_requested" &&
        input.toStatus !== "cancelled") ||
      (existing.status === "return_requested" && input.toStatus === "delivered");

    if (
      isRejectingRequest &&
      (!input.note || input.note.trim().length === 0)
    ) {
      throw AppError.validation(
        "A note is required when rejecting a customer cancellation or return request.",
        { note: ["Please provide a reason note for rejecting this request."] },
      );
    }

    return transitionOrderStatusInTx(tx, {
      orderId: input.orderId,
      toStatus: input.toStatus,
      actorType: "staff",
      actorUserId: ctx.user.id,
      note: input.note,
      internalNote: input.internalNote,
      auditActor: ctx,
    });
  });

  try {
    await dispatchPendingNotifications(2);
  } catch {
    // Notification delivery failure never fails committed status transition
  }

  return res;
}

export async function bulkMarkOrdersPacked(
  ctx: StaffContext,
  input: BulkMarkPackedInput,
) {
  if (!can(ctx, "orders.update_status")) {
    throw AppError.forbidden(
      "Missing required permission: orders.update_status",
    );
  }

  const uniqueIds = Array.from(new Set(input.orderIds));

  const summary = await db.transaction(async (tx) => {
    const lockedOrders = await tx
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        status: orders.status,
      })
      .from(orders)
      .where(inArray(orders.id, uniqueIds))
      .for("update");

    const updatedOrderNumbers: string[] = [];
    const skipped: Array<{ orderId: string; orderNumber: string; reason: string }> =
      [];

    for (const order of lockedOrders) {
      if (order.status === "confirmed") {
        await transitionOrderStatusInTx(tx, {
          orderId: order.id,
          toStatus: "processing",
          actorType: "staff",
          actorUserId: ctx.user.id,
          note: input.note ?? "Moved to processing for packing",
          auditActor: ctx,
        });
        await transitionOrderStatusInTx(tx, {
          orderId: order.id,
          toStatus: "packed",
          actorType: "staff",
          actorUserId: ctx.user.id,
          note: input.note ?? "Marked packed in bulk",
          auditActor: ctx,
        });
        updatedOrderNumbers.push(order.orderNumber);
      } else if (order.status === "processing") {
        await transitionOrderStatusInTx(tx, {
          orderId: order.id,
          toStatus: "packed",
          actorType: "staff",
          actorUserId: ctx.user.id,
          note: input.note ?? "Marked packed in bulk",
          auditActor: ctx,
        });
        updatedOrderNumbers.push(order.orderNumber);
      } else {
        skipped.push({
          orderId: order.id,
          orderNumber: order.orderNumber,
          reason: `Status "${order.status}" cannot be bulk-packed.`,
        });
      }
    }

    return {
      updatedCount: updatedOrderNumbers.length,
      updatedOrderNumbers,
      skipped,
    };
  });

  if (summary.updatedCount > 0) {
    try {
      await dispatchPendingNotifications(2);
    } catch {
      // Delivery failure never rolls back committed transitions
    }
  }

  return summary;
}

export async function updateAdminOrderShipping(
  ctx: StaffContext,
  input: UpdateOrderShippingInput,
) {
  if (!can(ctx, "orders.edit_shipping")) {
    throw AppError.forbidden(
      "Missing required permission: orders.edit_shipping",
    );
  }

  return db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, input.orderId))
      .for("update")
      .limit(1);

    if (!order) {
      throw AppError.notFound("Order not found.");
    }

    const now = new Date();
    const nextCourier = input.courierName ?? null;
    const nextTrackingNumber = input.trackingNumber ?? null;
    const nextTrackingUrl = input.trackingUrl ?? null;
    const nextEta = input.expectedDeliveryDate ?? null;

    await tx
      .update(orders)
      .set({
        courierName: nextCourier,
        trackingNumber: nextTrackingNumber,
        trackingUrl: nextTrackingUrl,
        expectedDeliveryDate: nextEta,
        updatedAt: now,
      })
      .where(eq(orders.id, order.id));

    await tx.insert(orderStatusHistory).values({
      orderId: order.id,
      fromStatus: order.status,
      toStatus: order.status,
      note: "Shipping details updated",
      actorUserId: ctx.user.id,
      actorType: "staff",
    });

    await audit(tx, ctx, {
      action: "order.shipping.updated",
      entityType: "order",
      entityId: order.id,
      before: {
        courierName: order.courierName,
        trackingNumber: order.trackingNumber,
        trackingUrl: order.trackingUrl,
        expectedDeliveryDate: order.expectedDeliveryDate,
      },
      after: {
        courierName: nextCourier,
        trackingNumber: nextTrackingNumber,
        trackingUrl: nextTrackingUrl,
        expectedDeliveryDate: nextEta,
      },
    });

    return {
      orderId: order.id,
      courierName: nextCourier,
      trackingNumber: nextTrackingNumber,
      trackingUrl: nextTrackingUrl,
      expectedDeliveryDate: nextEta,
    };
  });
}

export async function updateAdminOrderNotes(
  ctx: StaffContext,
  input: UpdateOrderNotesInput,
) {
  if (!can(ctx, "orders.update_status")) {
    throw AppError.forbidden(
      "Missing required permission: orders.update_status",
    );
  }

  return db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, input.orderId))
      .for("update")
      .limit(1);

    if (!order) {
      throw AppError.notFound("Order not found.");
    }

    const nextInternal = input.internalNotes ?? null;
    const nextDelivery = input.deliveryNotes ?? null;

    await tx
      .update(orders)
      .set({
        internalNotes: nextInternal,
        deliveryNotes: nextDelivery,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id));

    await audit(tx, ctx, {
      action: "order.notes.updated",
      entityType: "order",
      entityId: order.id,
      before: {
        internalNotes: order.internalNotes,
        deliveryNotes: order.deliveryNotes,
      },
      after: {
        internalNotes: nextInternal,
        deliveryNotes: nextDelivery,
      },
    });

    return {
      orderId: order.id,
      internalNotes: nextInternal,
      deliveryNotes: nextDelivery,
    };
  });
}

async function callRazorpayRefundApi(params: {
  razorpayPaymentId: string;
  amountPaise: number;
  orderId: string;
  reason: string;
}): Promise<{ id: string; status: string; amount: number }> {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw AppError.paymentFailed("Razorpay credentials are not configured.");
  }

  const basicAuth = Buffer.from(
    `${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`,
  ).toString("base64");

  const res = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(params.razorpayPaymentId)}/refund`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: params.amountPaise,
        notes: {
          orderId: params.orderId,
          reason: params.reason,
        },
      }),
      cache: "no-store",
    },
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    log.error("razorpay.refund_failed", {
      status: res.status,
      orderId: params.orderId,
      razorpayPaymentId: params.razorpayPaymentId,
      body: errText.slice(0, 300),
    });
    throw AppError.paymentFailed(
      "Razorpay refund request failed. No money was refunded.",
    );
  }

  const data = (await res.json()) as {
    id?: string;
    status?: string;
    amount?: number;
  };
  if (!data.id) {
    throw AppError.paymentFailed(
      "Razorpay returned an unexpected refund response.",
    );
  }

  return {
    id: data.id,
    status: data.status ?? "pending",
    amount: data.amount ?? params.amountPaise,
  };
}

function isRefundEligibleOrder(order: {
  status: OrderStatus;
  paymentStatus: string;
}): boolean {
  const validStatus =
    order.status === "cancelled" ||
    order.status === "returned" ||
    (order.status === "refund_initiated" &&
      order.paymentStatus === "partially_refunded");

  const validPaymentStatus =
    order.paymentStatus === "paid" ||
    order.paymentStatus === "partially_refunded";

  return validStatus && validPaymentStatus;
}

export async function refundAdminOrder(
  ctx: StaffContext,
  input: RefundOrderInput,
) {
  if (!can(ctx, "orders.refund")) {
    throw AppError.forbidden("Missing required permission: orders.refund");
  }

  // The amount is reserved (refund row inserted under the order lock) before the
  // gateway call so concurrent refunds can't both pass the balance check.
  const reservation = await db.transaction(async (tx) => {
    const [order] = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, input.orderId))
      .for("update")
      .limit(1);

    if (!order) {
      throw AppError.notFound("Order not found.");
    }

    if (!isRefundEligibleOrder(order)) {
      throw AppError.validation(
        "Refunds are only allowed for cancelled or returned orders with paid or partially refunded status.",
      );
    }

    const alreadyRefunded = await sumOrderRefundsPaise(tx, order.id, [
      "initiated",
      "processed",
    ]);
    const remaining = order.totalPaise - alreadyRefunded;
    if (input.amountPaise > remaining) {
      throw AppError.validation(
        `Refund amount exceeds remaining refundable balance (${remaining} paise).`,
        { amountPaise: ["Amount exceeds remaining refundable order total."] },
      );
    }

    const [capturedPayment] = await tx
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.orderId, order.id),
          inArray(payments.status, ["captured", "partially_refunded"]),
          or(
            isNull(payments.failureCode),
            ne(payments.failureCode, DUPLICATE_CAPTURE_CODE),
          ),
        ),
      )
      .orderBy(desc(payments.createdAt))
      .limit(1);

    const gatewayPaymentId =
      order.paymentMethod === "razorpay" && features.onlinePayments
        ? (capturedPayment?.razorpayPaymentId ?? null)
        : null;
    const now = new Date();

    const [refundRow] = await tx
      .insert(refunds)
      .values({
        orderId: order.id,
        paymentId: capturedPayment?.id ?? null,
        amountPaise: input.amountPaise,
        reason: input.reason,
        status: gatewayPaymentId ? "initiated" : "processed",
        initiatedBy: ctx.user.id,
        processedAt: gatewayPaymentId ? null : now,
      })
      .returning({ id: refunds.id });

    const pending: PendingRefund = {
      refundId: refundRow!.id,
      orderId: order.id,
      paymentId: capturedPayment?.id ?? null,
      amountPaise: input.amountPaise,
      reason: input.reason,
      before: {
        status: order.status,
        paymentStatus: order.paymentStatus,
        refundedPaise: alreadyRefunded,
      },
    };

    if (!gatewayPaymentId) {
      return {
        result: await finalizeRefund(tx, ctx, pending, null),
        gateway: null,
      };
    }
    return { result: null, gateway: { pending, gatewayPaymentId } };
  });

  let result = reservation.result;
  if (reservation.gateway) {
    const { pending, gatewayPaymentId } = reservation.gateway;

    let gatewayRefund: { id: string; status: string; amount: number };
    try {
      gatewayRefund = await callRazorpayRefundApi({
        razorpayPaymentId: gatewayPaymentId,
        amountPaise: pending.amountPaise,
        orderId: pending.orderId,
        reason: pending.reason,
      });
    } catch (error) {
      await db
        .update(refunds)
        .set({ status: "failed", updatedAt: new Date() })
        .where(
          and(eq(refunds.id, pending.refundId), eq(refunds.status, "initiated")),
        )
        .catch((markError: unknown) => {
          log.error("refund.mark_failed_failed", {
            refundId: pending.refundId,
            error:
              markError instanceof Error ? markError.message : String(markError),
          });
        });
      throw error;
    }

    result = await db.transaction(async (tx) => {
      const now = new Date();
      await tx
        .update(refunds)
        .set({
          razorpayRefundId: gatewayRefund.id,
          ...(gatewayRefund.status === "processed"
            ? { status: "processed" as const, processedAt: now }
            : {}),
          updatedAt: now,
        })
        .where(eq(refunds.id, pending.refundId));
      return finalizeRefund(tx, ctx, pending, gatewayRefund.id);
    });
  }

  try {
    await dispatchPendingNotifications(2);
  } catch {
    // Delivery errors never roll back committed refund
  }

  return result!;
}

interface PendingRefund {
  refundId: string;
  orderId: string;
  paymentId: string | null;
  amountPaise: number;
  reason: string;
  before: {
    status: OrderStatus;
    paymentStatus: (typeof orders.$inferSelect)["paymentStatus"];
    refundedPaise: number;
  };
}

async function finalizeRefund(
  tx: DbTransaction,
  ctx: StaffContext,
  pending: PendingRefund,
  razorpayRefundId: string | null,
) {
  const [order] = await tx
    .select()
    .from(orders)
    .where(eq(orders.id, pending.orderId))
    .for("update")
    .limit(1);
  const [refund] = await tx
    .select({ status: refunds.status })
    .from(refunds)
    .where(eq(refunds.id, pending.refundId))
    .limit(1);

  if (!order) {
    throw AppError.notFound("Order not found.");
  }
  const refundStatus: "initiated" | "processed" =
    refund?.status === "processed" ? "processed" : "initiated";

  if (pending.paymentId) {
    await syncPaymentRefundTotals(tx, pending.paymentId);
  }

  let finalOrderStatus: OrderStatus = order.status;
  let finalPaymentStatus = order.paymentStatus;

  if (order.status === "cancelled" || order.status === "returned") {
    await transitionOrderStatusInTx(tx, {
      orderId: order.id,
      toStatus: "refund_initiated",
      actorType: "staff",
      actorUserId: ctx.user.id,
      note: pending.reason,
      auditActor: ctx,
    });
    finalOrderStatus = "refund_initiated";
  }

  const reservedTotal = await sumOrderRefundsPaise(tx, order.id, [
    "initiated",
    "processed",
  ]);
  const processedTotal = await sumOrderRefundsPaise(tx, order.id, [
    "processed",
  ]);

  if (
    finalOrderStatus === "refund_initiated" &&
    processedTotal >= order.totalPaise
  ) {
    await transitionOrderStatusInTx(tx, {
      orderId: order.id,
      toStatus: "refunded",
      actorType: "staff",
      actorUserId: ctx.user.id,
      note: razorpayRefundId
        ? `Razorpay refund processed (${razorpayRefundId})`
        : `Manual refund completed: ${pending.reason}`,
      auditActor: ctx,
    });
    finalOrderStatus = "refunded";
    finalPaymentStatus = "refunded";
  } else if (reservedTotal < order.totalPaise) {
    finalPaymentStatus = "partially_refunded";
    await tx
      .update(orders)
      .set({
        paymentStatus: "partially_refunded",
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id));
  }

  await audit(tx, ctx, {
    action: "order.refund.created",
    entityType: "order",
    entityId: order.id,
    before: pending.before,
    after: {
      refundId: pending.refundId,
      amountPaise: pending.amountPaise,
      totalRefundedPaise: reservedTotal,
      status: finalOrderStatus,
      paymentStatus: finalPaymentStatus,
      mode: razorpayRefundId ? "razorpay" : "manual",
      razorpayRefundId,
    },
  });

  return {
    refundId: pending.refundId,
    orderId: order.id,
    amountPaise: pending.amountPaise,
    status: finalOrderStatus,
    paymentStatus: finalPaymentStatus,
    refundStatus,
  };
}

const CSV_HEADERS = [
  "Order Number",
  "Placed At",
  "Status",
  "Payment Method",
  "Payment Status",
  "Customer Name",
  "Customer Email",
  "Customer Phone",
  "Shipping City",
  "Shipping PIN",
  "Items Subtotal (INR)",
  "Discount (INR)",
  "Shipping (INR)",
  "Total (INR)",
  "Coupon Code",
  "Courier",
  "Tracking Number",
];

function formatPaiseCsvRupees(paise: number): string {
  return (paise / 100).toFixed(2);
}

export async function createAdminOrdersCsvExport(
  ctx: StaffContext,
  rawQuery: Partial<AdminOrderListQuery>,
): Promise<{
  filename: string;
  rowCount: number;
  stream: ReadableStream<Uint8Array>;
}> {
  if (!can(ctx, "orders.export")) {
    throw AppError.forbidden("Missing required permission: orders.export");
  }

  const query = adminOrderListQuerySchema.parse(rawQuery);
  const where = buildOrderFilters(ctx, query);
  const orderBy = resolveOrderSort(query.sort, query.sortDir);
  const canReadPii = can(ctx, "customers.read_pii");

  const [countRow] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(orders)
    .where(where);
  const rowCount = countRow?.total ?? 0;

  await audit(db, ctx, {
    action: "orders.exported",
    entityType: "order",
    entityId: "csv_export",
    after: {
      rowCount,
      filters: {
        status: query.status,
        paymentStatus: query.paymentStatus,
        paymentMethod: query.paymentMethod,
        customerId: query.customerId ?? null,
        from: query.from ?? null,
        to: query.to ?? null,
        hasSearch: Boolean(query.q),
        selectedIdsCount: query.ids?.length ?? 0,
      },
    },
  });

  const encoder = new TextEncoder();
  const batchSize = 200;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        controller.enqueue(encoder.encode(`${toCsvRow(CSV_HEADERS)}\r\n`));

        let offset = 0;
        while (true) {
          const batch = await db
            .select({
              orderNumber: orders.orderNumber,
              placedAt: orders.placedAt,
              status: orders.status,
              paymentMethod: orders.paymentMethod,
              paymentStatus: orders.paymentStatus,
              contactName: orders.contactName,
              contactEmail: orders.contactEmail,
              contactPhone: orders.contactPhone,
              shippingAddress: orders.shippingAddress,
              itemsSubtotalPaise: orders.itemsSubtotalPaise,
              discountPaise: orders.discountPaise,
              shippingPaise: orders.shippingPaise,
              totalPaise: orders.totalPaise,
              couponCode: orders.couponCode,
              courierName: orders.courierName,
              trackingNumber: orders.trackingNumber,
            })
            .from(orders)
            .where(where)
            .orderBy(orderBy, desc(orders.createdAt))
            .limit(batchSize)
            .offset(offset);

          if (batch.length === 0) break;

          const lines = batch.map((row) =>
            toCsvRow([
              row.orderNumber,
              row.placedAt.toISOString(),
              row.status,
              row.paymentMethod,
              row.paymentStatus,
              row.contactName,
              canReadPii ? row.contactEmail : maskEmail(row.contactEmail),
              canReadPii ? row.contactPhone : maskPhone(row.contactPhone),
              row.shippingAddress.city,
              row.shippingAddress.pincode,
              formatPaiseCsvRupees(row.itemsSubtotalPaise),
              formatPaiseCsvRupees(row.discountPaise),
              formatPaiseCsvRupees(row.shippingPaise),
              formatPaiseCsvRupees(row.totalPaise),
              row.couponCode ?? "",
              row.courierName ?? "",
              row.trackingNumber ?? "",
            ]),
          );

          controller.enqueue(encoder.encode(`${lines.join("\r\n")}\r\n`));

          offset += batch.length;
          if (batch.length < batchSize) break;
        }

        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
  });

  const dateStamp = new Date().toISOString().slice(0, 10);
  return {
    filename: `tokrie-orders-${dateStamp}.csv`,
    rowCount,
    stream,
  };
}

export async function reconcileAdminPayment(
  ctx: StaffContext,
  input: ReconcilePaymentInput,
) {
  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.id, input.paymentId),
          eq(payments.orderId, input.orderId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Payment record for this order");
    }

    const isSettled =
      input.settlementStatus === "settled" ||
      input.settlementStatus === "reconciled";

    const nextSettledAt = isSettled
      ? (existing.settledAt ?? new Date())
      : null;

    const [updated] = await tx
      .update(payments)
      .set({
        utrReference: input.utrReference ?? null,
        gatewayMethod: input.gatewayMethod ?? existing.gatewayMethod ?? null,
        settlementStatus: input.settlementStatus,
        settlementReference: input.settlementReference ?? null,
        gatewayFeePaise:
          input.gatewayFeePaise !== undefined
            ? input.gatewayFeePaise
            : existing.gatewayFeePaise,
        settledAt: nextSettledAt,
        reconciliationNotes: input.reconciliationNotes ?? null,
        updatedAt: new Date(),
      })
      .where(eq(payments.id, existing.id))
      .returning();

    await audit(tx, ctx, {
      action: "payment.reconciled",
      entityType: "payment",
      entityId: existing.id,
      before: {
        orderId: existing.orderId,
        utrReference: existing.utrReference,
        gatewayMethod: existing.gatewayMethod,
        settlementStatus: existing.settlementStatus,
        settlementReference: existing.settlementReference,
        gatewayFeePaise: existing.gatewayFeePaise,
        reconciliationNotes: existing.reconciliationNotes,
      },
      after: {
        orderId: existing.orderId,
        utrReference: updated.utrReference,
        gatewayMethod: updated.gatewayMethod,
        settlementStatus: updated.settlementStatus,
        settlementReference: updated.settlementReference,
        gatewayFeePaise: updated.gatewayFeePaise,
        reconciliationNotes: updated.reconciliationNotes,
      },
    });

    return updated;
  });
}

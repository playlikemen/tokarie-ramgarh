import "server-only";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { env } from "@/env";
import { features } from "@/server/config";
import { db } from "@/server/db/client";
import { user as userTable, userAddresses } from "@/server/db/schema/auth";
import { products, sellers } from "@/server/db/schema/catalog";
import { wishlistItems, wishlists } from "@/server/db/schema/engagement";
import { deliveryZones } from "@/server/db/schema/geo";
import {
  orderItems,
  orderStatusHistory,
  orders,
  type ShippingAddressSnapshot,
} from "@/server/db/schema/orders";
import { payments, refunds } from "@/server/db/schema/payments";
import { AppError } from "@/server/errors";
import { getUnreadNotificationCount } from "./notifications";
import type { OrderStatus } from "./order-status";
import { getDeliverySettings } from "./settings";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type OrderListFilter = "all" | "active" | "delivered" | "cancelled";

const ACTIVE_ORDER_STATUSES: OrderStatus[] = [
  "placed",
  "confirmed",
  "processing",
  "packed",
  "shipped",
  "out_for_delivery",
  "cancellation_requested",
  "return_requested",
  "refund_initiated",
];

const CANCELLED_OR_RETURNED_STATUSES: OrderStatus[] = [
  "cancelled",
  "returned",
  "refunded",
];

export interface CustomerOrderSummaryItem {
  id: string;
  productName: string;
  variantName: string;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
  imageUrl: string | null;
}

export interface CustomerOrderListEntry {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMethod: "razorpay" | "cod";
  paymentStatus: (typeof orders.$inferSelect)["paymentStatus"];
  totalPaise: number;
  placedAt: Date;
  itemCount: number;
  items: CustomerOrderSummaryItem[];
}

export interface CustomerOverview {
  recentOrders: CustomerOrderListEntry[];
  totalOrderCount: number;
  addressCount: number;
  unreadNotificationCount: number;
  wishlistCount: number;
}

export interface CustomerOrderDetail {
  order: {
    id: string;
    orderNumber: string;
    status: OrderStatus;
    paymentMethod: "razorpay" | "cod";
    paymentStatus: (typeof orders.$inferSelect)["paymentStatus"];
    contactName: string;
    contactPhone: string;
    contactEmail: string;
    shippingAddress: ShippingAddressSnapshot;
    deliveryInstructions: string | null;
    itemsSubtotalPaise: number;
    discountPaise: number;
    shippingPaise: number;
    totalPaise: number;
    couponCode: string | null;
    courierName: string | null;
    trackingNumber: string | null;
    trackingUrl: string | null;
    expectedDeliveryDate: string | null;
    deliveryNotes: string | null;
    reservationExpiresAt: Date | null;
    placedAt: Date;
    deliveredAt: Date | null;
    cancelledAt: Date | null;
    cancelReason: string | null;
  };
  items: Array<{
    id: string;
    productId: string;
    variantId: string;
    productName: string;
    variantName: string;
    sku: string;
    imageUrl: string | null;
    unitPricePaise: number;
    unitMrpPaise: number;
    quantity: number;
    lineDiscountPaise: number;
    lineTotalPaise: number;
  }>;
  history: Array<{
    id: string;
    fromStatus: OrderStatus | null;
    toStatus: OrderStatus;
    note: string | null;
    actorType: "customer" | "staff" | "system" | "gateway";
    createdAt: Date;
  }>;
  paymentInfo: {
    method: "razorpay" | "cod";
    status: (typeof orders.$inferSelect)["paymentStatus"];
    gatewayStatus: (typeof payments.$inferSelect)["status"] | null;
    maskedPaymentRef: string | null;
    capturedAt: Date | null;
    failureReason: string | null;
  };
  refunds: Array<{
    id: string;
    amountPaise: number;
    reason: string;
    status: (typeof refunds.$inferSelect)["status"];
    processedAt: Date | null;
    createdAt: Date;
  }>;
  actions: {
    canDirectCancel: boolean;
    canRequestCancel: boolean;
    canRequestReturn: boolean;
    canRetryPayment: boolean;
    canSwitchToCod: boolean;
    returnWindowDays: number;
    returnWindowDeadline: Date | null;
  };
}

function maskGatewayReference(ref: string | null | undefined): string | null {
  if (!ref) return null;
  const trimmed = ref.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length <= 8) return trimmed;
  return `••••${trimmed.slice(-8)}`;
}

async function hydrateOrderItemsForOrders(
  orderIds: string[],
): Promise<Map<string, CustomerOrderSummaryItem[]>> {
  const map = new Map<string, CustomerOrderSummaryItem[]>();
  if (orderIds.length === 0) return map;

  const rows = await db
    .select({
      orderId: orderItems.orderId,
      id: orderItems.id,
      productName: orderItems.productName,
      variantName: orderItems.variantName,
      quantity: orderItems.quantity,
      unitPricePaise: orderItems.unitPricePaise,
      lineTotalPaise: orderItems.lineTotalPaise,
      imageUrl: orderItems.imageUrl,
    })
    .from(orderItems)
    .where(inArray(orderItems.orderId, orderIds))
    .orderBy(asc(orderItems.createdAt));

  for (const row of rows) {
    const existing = map.get(row.orderId) ?? [];
    existing.push({
      id: row.id,
      productName: row.productName,
      variantName: row.variantName,
      quantity: row.quantity,
      unitPricePaise: row.unitPricePaise,
      lineTotalPaise: row.lineTotalPaise,
      imageUrl: row.imageUrl,
    });
    map.set(row.orderId, existing);
  }

  return map;
}

export async function getCustomerOverview(
  userId: string,
): Promise<CustomerOverview> {
  const [recentOrderRows, orderCountRows, addressCountRows, unreadCount, wishlistCountRows] =
    await Promise.all([
      db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          status: orders.status,
          paymentMethod: orders.paymentMethod,
          paymentStatus: orders.paymentStatus,
          totalPaise: orders.totalPaise,
          placedAt: orders.placedAt,
        })
        .from(orders)
        .where(eq(orders.userId, userId))
        .orderBy(desc(orders.placedAt), desc(orders.createdAt))
        .limit(3),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(orders)
        .where(eq(orders.userId, userId)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(userAddresses)
        .where(eq(userAddresses.userId, userId)),
      getUnreadNotificationCount(userId),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(wishlists)
        .innerJoin(wishlistItems, eq(wishlistItems.wishlistId, wishlists.id))
        .innerJoin(products, eq(wishlistItems.productId, products.id))
        .innerJoin(sellers, eq(products.sellerId, sellers.id))
        .where(
          and(
            eq(wishlists.userId, userId),
            eq(products.status, "active"),
            isNull(products.archivedAt),
            eq(sellers.status, "active"),
          ),
        ),
    ]);

  const itemsByOrder = await hydrateOrderItemsForOrders(
    recentOrderRows.map((o) => o.id),
  );

  const recentOrders: CustomerOrderListEntry[] = recentOrderRows.map((o) => {
    const items = itemsByOrder.get(o.id) ?? [];
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    return {
      ...o,
      itemCount,
      items,
    };
  });

  return {
    recentOrders,
    totalOrderCount: orderCountRows[0]?.count ?? 0,
    addressCount: addressCountRows[0]?.count ?? 0,
    unreadNotificationCount: unreadCount,
    wishlistCount: wishlistCountRows[0]?.count ?? 0,
  };
}

export async function listCustomerOrders(
  userId: string,
  opts: {
    filter?: OrderListFilter;
    page?: number;
    pageSize?: number;
  } = {},
): Promise<{
  orders: CustomerOrderListEntry[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  filter: OrderListFilter;
}> {
  const filter: OrderListFilter = opts.filter ?? "all";
  const pageSize = Math.min(Math.max(1, opts.pageSize ?? 10), 50);
  const requestedPage = Math.max(1, opts.page ?? 1);

  const conditions = [eq(orders.userId, userId)];
  if (filter === "active") {
    conditions.push(inArray(orders.status, ACTIVE_ORDER_STATUSES));
  } else if (filter === "delivered") {
    conditions.push(eq(orders.status, "delivered"));
  } else if (filter === "cancelled") {
    conditions.push(inArray(orders.status, CANCELLED_OR_RETURNED_STATUSES));
  }

  const whereClause = and(...conditions);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(orders)
    .where(whereClause);

  const total = countRow?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, totalPages);
  const offset = (page - 1) * pageSize;

  const orderRows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      paymentMethod: orders.paymentMethod,
      paymentStatus: orders.paymentStatus,
      totalPaise: orders.totalPaise,
      placedAt: orders.placedAt,
    })
    .from(orders)
    .where(whereClause)
    .orderBy(desc(orders.placedAt), desc(orders.createdAt))
    .limit(pageSize)
    .offset(offset);

  const itemsByOrder = await hydrateOrderItemsForOrders(
    orderRows.map((o) => o.id),
  );

  return {
    orders: orderRows.map((o) => {
      const items = itemsByOrder.get(o.id) ?? [];
      return {
        ...o,
        itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
        items,
      };
    }),
    total,
    page,
    pageSize,
    totalPages,
    filter,
  };
}

export async function getCustomerOrderDetail(
  userId: string,
  orderId: string,
): Promise<CustomerOrderDetail | null> {
  if (!UUID_REGEX.test(orderId)) {
    return null;
  }

  const [order] = await db
    .select({
      id: orders.id,
      userId: orders.userId,
      orderNumber: orders.orderNumber,
      status: orders.status,
      paymentMethod: orders.paymentMethod,
      paymentStatus: orders.paymentStatus,
      contactName: orders.contactName,
      contactPhone: orders.contactPhone,
      contactEmail: orders.contactEmail,
      shippingAddress: orders.shippingAddress,
      deliveryInstructions: orders.deliveryInstructions,
      itemsSubtotalPaise: orders.itemsSubtotalPaise,
      discountPaise: orders.discountPaise,
      shippingPaise: orders.shippingPaise,
      totalPaise: orders.totalPaise,
      couponCode: orders.couponCode,
      courierName: orders.courierName,
      trackingNumber: orders.trackingNumber,
      trackingUrl: orders.trackingUrl,
      expectedDeliveryDate: orders.expectedDeliveryDate,
      deliveryNotes: orders.deliveryNotes,
      reservationExpiresAt: orders.reservationExpiresAt,
      placedAt: orders.placedAt,
      deliveredAt: orders.deliveredAt,
      cancelledAt: orders.cancelledAt,
      cancelReason: orders.cancelReason,
    })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order || order.userId !== userId) {
    return null;
  }

  const [items, history, paymentRows, refundRows, deliverySettings, zoneRows] =
    await Promise.all([
      db
        .select({
          id: orderItems.id,
          productId: orderItems.productId,
          variantId: orderItems.variantId,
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
        .where(eq(orderItems.orderId, order.id))
        .orderBy(asc(orderItems.createdAt)),
      db
        .select({
          id: orderStatusHistory.id,
          fromStatus: orderStatusHistory.fromStatus,
          toStatus: orderStatusHistory.toStatus,
          note: orderStatusHistory.note,
          actorType: orderStatusHistory.actorType,
          createdAt: orderStatusHistory.createdAt,
        })
        .from(orderStatusHistory)
        .where(eq(orderStatusHistory.orderId, order.id))
        .orderBy(asc(orderStatusHistory.createdAt)),
      db
        .select({
          id: payments.id,
          status: payments.status,
          razorpayPaymentId: payments.razorpayPaymentId,
          capturedAt: payments.capturedAt,
          failureReason: payments.failureReason,
        })
        .from(payments)
        .where(eq(payments.orderId, order.id))
        .orderBy(desc(payments.createdAt))
        .limit(1),
      db
        .select({
          id: refunds.id,
          amountPaise: refunds.amountPaise,
          reason: refunds.reason,
          status: refunds.status,
          processedAt: refunds.processedAt,
          createdAt: refunds.createdAt,
        })
        .from(refunds)
        .where(eq(refunds.orderId, order.id))
        .orderBy(desc(refunds.createdAt)),
      getDeliverySettings(),
      db
        .select({
          isServiceable: deliveryZones.isServiceable,
          codAvailable: deliveryZones.codAvailable,
        })
        .from(deliveryZones)
        .where(eq(deliveryZones.pincode, order.shippingAddress.pincode))
        .limit(1),
    ]);

  const latestPayment = paymentRows[0] ?? null;
  const zone = zoneRows[0];
  const devFallbackAllowed =
    deliverySettings.allowAllPincodesInDev &&
    env.NODE_ENV !== "production" &&
    env.NODE_ENV !== "test";
  const zoneAllowsCod = zone
    ? zone.isServiceable && zone.codAvailable
    : devFallbackAllowed;

  const canDirectCancel =
    order.status === "placed" &&
    order.paymentMethod === "cod" &&
    order.paymentStatus !== "paid";

  const canRequestCancel =
    !canDirectCancel &&
    (order.status === "placed" ||
      order.status === "confirmed" ||
      order.status === "processing");

  const returnWindowDeadline = order.deliveredAt
    ? new Date(
        order.deliveredAt.getTime() +
          deliverySettings.returnWindowDays * 24 * 60 * 60 * 1000,
      )
    : null;

  const canRequestReturn =
    order.status === "delivered" &&
    Boolean(returnWindowDeadline) &&
    Date.now() <= returnWindowDeadline!.getTime();

  const reservationExpired = Boolean(
    order.reservationExpiresAt && order.reservationExpiresAt <= new Date(),
  );

  const canRetryPayment =
    features.onlinePayments &&
    order.status === "placed" &&
    order.paymentMethod === "razorpay" &&
    order.paymentStatus !== "paid" &&
    !reservationExpired;

  const canSwitchToCod =
    order.status === "placed" &&
    order.paymentMethod === "razorpay" &&
    order.paymentStatus !== "paid" &&
    !reservationExpired &&
    deliverySettings.codEnabled &&
    order.totalPaise <= deliverySettings.codMaxOrderPaise &&
    zoneAllowsCod;

  const { userId: _omitUserId, ...safeOrder } = order;
  void _omitUserId;

  return {
    order: safeOrder,
    items,
    history,
    paymentInfo: {
      method: order.paymentMethod,
      status: order.paymentStatus,
      gatewayStatus: latestPayment?.status ?? null,
      maskedPaymentRef: maskGatewayReference(latestPayment?.razorpayPaymentId),
      capturedAt: latestPayment?.capturedAt ?? null,
      failureReason:
        order.paymentStatus === "failed"
          ? (latestPayment?.failureReason ?? null)
          : null,
    },
    refunds: refundRows,
    actions: {
      canDirectCancel,
      canRequestCancel,
      canRequestReturn,
      canRetryPayment,
      canSwitchToCod,
      returnWindowDays: deliverySettings.returnWindowDays,
      returnWindowDeadline,
    },
  };
}

export async function updateCustomerProfile(
  userId: string,
  input: { name: string; phone: string },
): Promise<{ id: string; name: string; email: string; phone: string | null }> {
  const [updated] = await db
    .update(userTable)
    .set({
      name: input.name.trim(),
      phone: input.phone.trim(),
      updatedAt: new Date(),
    })
    .where(eq(userTable.id, userId))
    .returning({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      phone: userTable.phone,
    });

  if (!updated) {
    throw AppError.notFound("Customer account not found.");
  }

  return updated;
}

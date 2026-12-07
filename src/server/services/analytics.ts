import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, isNull, lte, ne, sql } from "drizzle-orm";
import { features } from "@/server/config";
import { db } from "@/server/db/client";
import { user } from "@/server/db/schema/auth";
import {
  categories,
  productVariants,
  products,
  sellerSubmissions,
  sellers,
} from "@/server/db/schema/catalog";
import { contentPages, newsletterSubscribers } from "@/server/db/schema/content";
import { reviews } from "@/server/db/schema/engagement";
import { inventory } from "@/server/db/schema/inventory";
import { orderItems, orders } from "@/server/db/schema/orders";
import { staffMembers } from "@/server/db/schema/rbac";
import { maskEmail } from "./admin-search";

export type AnalyticsRange = "7d" | "30d" | "90d" | "custom";

export interface DashboardAnalyticsInput {
  range?: AnalyticsRange;
  from?: string | Date;
  to?: string | Date;
  includePii?: boolean;
}

export interface RevenueByDayPoint {
  date: string;
  revenuePaise: number;
  ordersCount: number;
}

export interface OrdersByDayPoint {
  date: string;
  ordersCount: number;
  paidOrdersCount: number;
}

export interface RevenueByCategoryItem {
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  revenuePaise: number;
  unitsSold: number;
  ordersCount: number;
}

export interface TopProductItem {
  productId: string;
  productName: string;
  productSlug: string;
  revenuePaise: number;
  unitsSold: number;
  ordersCount: number;
}

export interface RecentOrderItem {
  id: string;
  orderNumber: string;
  contactName: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  totalPaise: number;
  placedAt: Date;
}

export interface RecentCustomerItem {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

export interface LowStockDashboardItem {
  variantId: string;
  productId: string;
  productName: string;
  sku: string;
  variantName: string;
  onHand: number;
  reserved: number;
  available: number;
  lowStockThreshold: number;
}

export interface DashboardAnalyticsResult {
  range: AnalyticsRange;
  periodStart: Date;
  periodEnd: Date;
  previousPeriodStart: Date;
  previousPeriodEnd: Date;
  totalOrders: number;
  previousTotalOrders: number;
  totalOrdersDeltaPercent: number | null;
  paidRevenuePaise: number;
  previousPaidRevenuePaise: number;
  paidRevenueDeltaPercent: number | null;
  todaysOrdersIst: number;
  pendingOrdersCount: number;
  deliveredOrdersCount: number;
  previousDeliveredOrdersCount: number;
  deliveredOrdersDeltaPercent: number | null;
  customersCount: number;
  newCustomersCount: number;
  customersDeltaPercent: number | null;
  activeProductsCount: number;
  lowStockVariantsCount: number;
  outOfStockVariantsCount: number;
  placeholderContentCount: number;
  pendingSubmissionsCount: number;
  pendingReviewsCount: number;
  newsletterSubscribersCount: number;
  demoProductsCount: number;
  integrations: {
    onlinePayments: boolean;
    email: boolean;
    blobStorage: boolean;
    cron: boolean;
  };
  revenueByDay: RevenueByDayPoint[];
  ordersByDay: OrdersByDayPoint[];
  revenueByCategory: RevenueByCategoryItem[];
  topProducts: TopProductItem[];
  recentOrders: RecentOrderItem[];
  recentRegistrations: RecentCustomerItem[];
  lowStockItems: LowStockDashboardItem[];
}

const IST_OFFSET_MS = 19_800_000; // UTC+05:30
const DAY_MS = 86_400_000;

function getIstDayStartUtc(reference: Date): Date {
  const shifted = new Date(reference.getTime() + IST_OFFSET_MS);
  return new Date(
    Date.UTC(
      shifted.getUTCFullYear(),
      shifted.getUTCMonth(),
      shifted.getUTCDate(),
      0,
      0,
      0,
      0,
    ) - IST_OFFSET_MS,
  );
}

function parseDateParam(
  value: string | Date | undefined,
  bound: "start" | "end",
): Date | null {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const trimmed = value.trim();
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (ymd) {
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    const baseUtc = Date.UTC(year, month - 1, day, 0, 0, 0, 0);
    const check = new Date(baseUtc);
    if (
      check.getUTCFullYear() !== year ||
      check.getUTCMonth() !== month - 1 ||
      check.getUTCDate() !== day
    ) {
      return null;
    }
    const dayStart = baseUtc - IST_OFFSET_MS;
    return bound === "start"
      ? new Date(dayStart)
      : new Date(dayStart + DAY_MS - 1);
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function resolveAnalyticsWindow(input: DashboardAnalyticsInput): {
  range: AnalyticsRange;
  periodStart: Date;
  periodEnd: Date;
  previousPeriodStart: Date;
  previousPeriodEnd: Date;
  todayIstStart: Date;
  todayIstEnd: Date;
} {
  const now = new Date();
  const todayIstStart = getIstDayStartUtc(now);
  const todayIstEnd = new Date(todayIstStart.getTime() + DAY_MS - 1);

  const requestedRange: AnalyticsRange = input.range ?? "30d";
  if (requestedRange === "custom") {
    const parsedFrom = parseDateParam(input.from, "start");
    const parsedTo = parseDateParam(input.to, "end");
    if (parsedFrom && parsedTo) {
      const [start, end] =
        parsedFrom.getTime() <= parsedTo.getTime()
          ? [parsedFrom, parsedTo]
          : [parsedTo, parsedFrom];
      const spanMs = Math.max(DAY_MS, end.getTime() - start.getTime() + 1);
      const prevEnd = new Date(start.getTime() - 1);
      const prevStart = new Date(prevEnd.getTime() - spanMs + 1);
      return {
        range: "custom",
        periodStart: start,
        periodEnd: end,
        previousPeriodStart: prevStart,
        previousPeriodEnd: prevEnd,
        todayIstStart,
        todayIstEnd,
      };
    }
  }

  const effectiveRange: AnalyticsRange =
    requestedRange === "7d" || requestedRange === "90d"
      ? requestedRange
      : "30d";
  const days = effectiveRange === "7d" ? 7 : effectiveRange === "90d" ? 90 : 30;
  const periodStart = new Date(todayIstStart.getTime() - (days - 1) * DAY_MS);
  const periodEnd = todayIstEnd;
  const prevEnd = new Date(periodStart.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - days * DAY_MS + 1);

  return {
    range: effectiveRange,
    periodStart,
    periodEnd,
    previousPeriodStart: prevStart,
    previousPeriodEnd: prevEnd,
    todayIstStart,
    todayIstEnd,
  };
}

function calcDeltaPercent(current: number, previous: number): number | null {
  if (previous <= 0) {
    return current === 0 ? 0 : null;
  }
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export async function getDashboardAnalytics(
  input: DashboardAnalyticsInput = {},
): Promise<DashboardAnalyticsResult> {
  const {
    range,
    periodStart,
    periodEnd,
    previousPeriodStart,
    previousPeriodEnd,
    todayIstStart,
    todayIstEnd,
  } = resolveAnalyticsWindow(input);

  const includePii = Boolean(input.includePii);

  const paidOrderPredicate = and(
    eq(orders.paymentStatus, "paid"),
    ne(orders.status, "cancelled"),
    ne(orders.status, "refunded"),
  );

  const [
    periodOrderStatsRows,
    prevOrderStatsRows,
    todayOrdersRows,
    pendingOrdersRows,
    customerTotalRows,
    newCustomersRows,
    prevCustomersRows,
    activeProductsRows,
    stockHealthRows,
    placeholderContentRows,
    pendingSubmissionsRows,
    pendingReviewsRows,
    newsletterRows,
    demoProductsRows,
    revenueByDayRows,
    ordersByDayRows,
    revenueByCategoryRows,
    topProductRows,
    recentOrderRows,
    recentCustomerRows,
    lowStockItemRows,
  ] = await Promise.all([
    db
      .select({
        totalOrders: sql<number>`count(*)::int`,
        paidRevenuePaise: sql<string>`coalesce(sum(case when ${orders.paymentStatus} = 'paid' and ${orders.status} not in ('cancelled', 'refunded') then ${orders.totalPaise} else 0 end), 0)::text`,
        deliveredOrders: sql<number>`count(*) filter (where ${orders.status} = 'delivered')::int`,
      })
      .from(orders)
      .where(
        and(gte(orders.placedAt, periodStart), lte(orders.placedAt, periodEnd)),
      ),

    db
      .select({
        totalOrders: sql<number>`count(*)::int`,
        paidRevenuePaise: sql<string>`coalesce(sum(case when ${orders.paymentStatus} = 'paid' and ${orders.status} not in ('cancelled', 'refunded') then ${orders.totalPaise} else 0 end), 0)::text`,
        deliveredOrders: sql<number>`count(*) filter (where ${orders.status} = 'delivered')::int`,
      })
      .from(orders)
      .where(
        and(
          gte(orders.placedAt, previousPeriodStart),
          lte(orders.placedAt, previousPeriodEnd),
        ),
      ),

    db
      .select({
        cnt: sql<number>`count(*)::int`,
      })
      .from(orders)
      .where(
        and(
          gte(orders.placedAt, todayIstStart),
          lte(orders.placedAt, todayIstEnd),
        ),
      ),

    db
      .select({
        cnt: sql<number>`count(*)::int`,
      })
      .from(orders)
      .where(
        inArray(orders.status, ["placed", "confirmed", "processing", "packed"]),
      ),

    db
      .select({
        cnt: sql<number>`count(*)::int`,
      })
      .from(user)
      .leftJoin(
        staffMembers,
        and(eq(staffMembers.userId, user.id), eq(staffMembers.isActive, true)),
      )
      .where(isNull(staffMembers.userId)),

    db
      .select({
        cnt: sql<number>`count(*)::int`,
      })
      .from(user)
      .leftJoin(
        staffMembers,
        and(eq(staffMembers.userId, user.id), eq(staffMembers.isActive, true)),
      )
      .where(
        and(
          isNull(staffMembers.userId),
          gte(user.createdAt, periodStart),
          lte(user.createdAt, periodEnd),
        ),
      ),

    db
      .select({
        cnt: sql<number>`count(*)::int`,
      })
      .from(user)
      .leftJoin(
        staffMembers,
        and(eq(staffMembers.userId, user.id), eq(staffMembers.isActive, true)),
      )
      .where(
        and(
          isNull(staffMembers.userId),
          gte(user.createdAt, previousPeriodStart),
          lte(user.createdAt, previousPeriodEnd),
        ),
      ),

    db
      .select({
        cnt: sql<number>`count(*)::int`,
      })
      .from(products)
      .innerJoin(sellers, eq(products.sellerId, sellers.id))
      .where(
        and(
          eq(products.status, "active"),
          isNull(products.archivedAt),
          eq(sellers.status, "active"),
        ),
      ),

    db
      .select({
        lowStockCount: sql<number>`count(*) filter (where (${inventory.onHand} - ${inventory.reserved}) > 0 and (${inventory.onHand} - ${inventory.reserved}) <= ${inventory.lowStockThreshold})::int`,
        outOfStockCount: sql<number>`count(*) filter (where (${inventory.onHand} - ${inventory.reserved}) <= 0)::int`,
      })
      .from(inventory)
      .innerJoin(productVariants, eq(inventory.variantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(
        and(
          eq(productVariants.isActive, true),
          ne(products.status, "archived"),
          isNull(products.archivedAt),
        ),
      ),

    db
      .select({
        cnt: sql<number>`count(*)::int`,
      })
      .from(contentPages)
      .where(ilike(contentPages.body, "%[[REPLACE BEFORE LAUNCH]]%")),

    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(sellerSubmissions)
      .where(eq(sellerSubmissions.status, "pending")),

    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(reviews)
      .where(eq(reviews.status, "pending")),

    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(newsletterSubscribers)
      .where(isNull(newsletterSubscribers.unsubscribedAt)),

    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(products)
      .where(and(eq(products.isDemo, true), isNull(products.archivedAt))),

    db
      .select({
        date: sql<string>`to_char((${orders.placedAt} AT TIME ZONE 'Asia/Kolkata')::date, 'YYYY-MM-DD')`,
        revenuePaise: sql<string>`coalesce(sum(${orders.totalPaise}), 0)::text`,
        ordersCount: sql<number>`count(*)::int`,
      })
      .from(orders)
      .where(
        and(
          paidOrderPredicate,
          gte(orders.placedAt, periodStart),
          lte(orders.placedAt, periodEnd),
        ),
      )
      .groupBy(
        sql`to_char((${orders.placedAt} AT TIME ZONE 'Asia/Kolkata')::date, 'YYYY-MM-DD')`,
      )
      .orderBy(
        asc(
          sql`to_char((${orders.placedAt} AT TIME ZONE 'Asia/Kolkata')::date, 'YYYY-MM-DD')`,
        ),
      ),

    db
      .select({
        date: sql<string>`to_char((${orders.placedAt} AT TIME ZONE 'Asia/Kolkata')::date, 'YYYY-MM-DD')`,
        ordersCount: sql<number>`count(*)::int`,
        paidOrdersCount: sql<number>`count(*) filter (where ${orders.paymentStatus} = 'paid' and ${orders.status} not in ('cancelled', 'refunded'))::int`,
      })
      .from(orders)
      .where(
        and(gte(orders.placedAt, periodStart), lte(orders.placedAt, periodEnd)),
      )
      .groupBy(
        sql`to_char((${orders.placedAt} AT TIME ZONE 'Asia/Kolkata')::date, 'YYYY-MM-DD')`,
      )
      .orderBy(
        asc(
          sql`to_char((${orders.placedAt} AT TIME ZONE 'Asia/Kolkata')::date, 'YYYY-MM-DD')`,
        ),
      ),

    db
      .select({
        categoryId: categories.id,
        categoryName: categories.name,
        categorySlug: categories.slug,
        revenuePaise: sql<string>`coalesce(sum(${orderItems.lineTotalPaise}), 0)::text`,
        unitsSold: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`,
        ordersCount: sql<number>`count(distinct ${orders.id})::int`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .innerJoin(products, eq(orderItems.productId, products.id))
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(
        and(
          paidOrderPredicate,
          gte(orders.placedAt, periodStart),
          lte(orders.placedAt, periodEnd),
        ),
      )
      .groupBy(categories.id, categories.name, categories.slug)
      .orderBy(desc(sql`coalesce(sum(${orderItems.lineTotalPaise}), 0)`)),

    db
      .select({
        productId: products.id,
        productName: products.name,
        productSlug: products.slug,
        revenuePaise: sql<string>`coalesce(sum(${orderItems.lineTotalPaise}), 0)::text`,
        unitsSold: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`,
        ordersCount: sql<number>`count(distinct ${orders.id})::int`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .innerJoin(products, eq(orderItems.productId, products.id))
      .where(
        and(
          paidOrderPredicate,
          gte(orders.placedAt, periodStart),
          lte(orders.placedAt, periodEnd),
        ),
      )
      .groupBy(products.id, products.name, products.slug)
      .orderBy(
        desc(sql`coalesce(sum(${orderItems.lineTotalPaise}), 0)`),
        desc(sql`coalesce(sum(${orderItems.quantity}), 0)`),
      )
      .limit(5),

    db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        contactName: orders.contactName,
        status: orders.status,
        paymentStatus: orders.paymentStatus,
        paymentMethod: orders.paymentMethod,
        totalPaise: orders.totalPaise,
        placedAt: orders.placedAt,
      })
      .from(orders)
      .orderBy(desc(orders.placedAt), desc(orders.createdAt))
      .limit(8),

    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      })
      .from(user)
      .leftJoin(
        staffMembers,
        and(eq(staffMembers.userId, user.id), eq(staffMembers.isActive, true)),
      )
      .where(isNull(staffMembers.userId))
      .orderBy(desc(user.createdAt))
      .limit(5),

    db
      .select({
        variantId: productVariants.id,
        productId: products.id,
        productName: products.name,
        sku: productVariants.sku,
        variantName: productVariants.name,
        onHand: inventory.onHand,
        reserved: inventory.reserved,
        lowStockThreshold: inventory.lowStockThreshold,
      })
      .from(inventory)
      .innerJoin(productVariants, eq(inventory.variantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(
        and(
          eq(productVariants.isActive, true),
          ne(products.status, "archived"),
          isNull(products.archivedAt),
          sql`(${inventory.onHand} - ${inventory.reserved}) <= ${inventory.lowStockThreshold}`,
        ),
      )
      .orderBy(
        asc(sql`(${inventory.onHand} - ${inventory.reserved})`),
        asc(products.name),
      )
      .limit(8),
  ]);

  const periodStats = periodOrderStatsRows[0];
  const prevStats = prevOrderStatsRows[0];

  const totalOrders = periodStats?.totalOrders ?? 0;
  const previousTotalOrders = prevStats?.totalOrders ?? 0;
  const paidRevenuePaise = Number(periodStats?.paidRevenuePaise ?? "0");
  const previousPaidRevenuePaise = Number(prevStats?.paidRevenuePaise ?? "0");
  const deliveredOrdersCount = periodStats?.deliveredOrders ?? 0;
  const previousDeliveredOrdersCount = prevStats?.deliveredOrders ?? 0;
  const newCustomersCount = newCustomersRows[0]?.cnt ?? 0;
  const prevCustomersCount = prevCustomersRows[0]?.cnt ?? 0;

  return {
    range,
    periodStart,
    periodEnd,
    previousPeriodStart,
    previousPeriodEnd,
    totalOrders,
    previousTotalOrders,
    totalOrdersDeltaPercent: calcDeltaPercent(totalOrders, previousTotalOrders),
    paidRevenuePaise,
    previousPaidRevenuePaise,
    paidRevenueDeltaPercent: calcDeltaPercent(
      paidRevenuePaise,
      previousPaidRevenuePaise,
    ),
    todaysOrdersIst: todayOrdersRows[0]?.cnt ?? 0,
    pendingOrdersCount: pendingOrdersRows[0]?.cnt ?? 0,
    deliveredOrdersCount,
    previousDeliveredOrdersCount,
    deliveredOrdersDeltaPercent: calcDeltaPercent(
      deliveredOrdersCount,
      previousDeliveredOrdersCount,
    ),
    customersCount: customerTotalRows[0]?.cnt ?? 0,
    newCustomersCount,
    customersDeltaPercent: calcDeltaPercent(
      newCustomersCount,
      prevCustomersCount,
    ),
    activeProductsCount: activeProductsRows[0]?.cnt ?? 0,
    lowStockVariantsCount: stockHealthRows[0]?.lowStockCount ?? 0,
    outOfStockVariantsCount: stockHealthRows[0]?.outOfStockCount ?? 0,
    placeholderContentCount: placeholderContentRows[0]?.cnt ?? 0,
    pendingSubmissionsCount: pendingSubmissionsRows[0]?.cnt ?? 0,
    pendingReviewsCount: pendingReviewsRows[0]?.cnt ?? 0,
    newsletterSubscribersCount: newsletterRows[0]?.cnt ?? 0,
    demoProductsCount: demoProductsRows[0]?.cnt ?? 0,
    integrations: {
      onlinePayments: features.onlinePayments,
      email: features.email,
      blobStorage: features.blobStorage,
      cron: features.cron,
    },
    revenueByDay: revenueByDayRows.map((r) => ({
      date: r.date,
      revenuePaise: Number(r.revenuePaise),
      ordersCount: r.ordersCount,
    })),
    ordersByDay: ordersByDayRows,
    revenueByCategory: revenueByCategoryRows.map((r) => ({
      categoryId: r.categoryId,
      categoryName: r.categoryName,
      categorySlug: r.categorySlug,
      revenuePaise: Number(r.revenuePaise),
      unitsSold: r.unitsSold,
      ordersCount: r.ordersCount,
    })),
    topProducts: topProductRows.map((r) => ({
      productId: r.productId,
      productName: r.productName,
      productSlug: r.productSlug,
      revenuePaise: Number(r.revenuePaise),
      unitsSold: r.unitsSold,
      ordersCount: r.ordersCount,
    })),
    recentOrders: recentOrderRows,
    recentRegistrations: recentCustomerRows.map((c) => ({
      id: c.id,
      name: c.name,
      email: includePii ? c.email : maskEmail(c.email),
      createdAt: c.createdAt,
    })),
    lowStockItems: lowStockItemRows.map((item) => ({
      ...item,
      available: Math.max(0, item.onHand - item.reserved),
    })),
  };
}

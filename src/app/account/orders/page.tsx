import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Package } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { Price } from "@/components/shared/price";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { requireUserPage } from "@/server/auth/guards";
import {
  listCustomerOrders,
  type OrderListFilter,
} from "@/server/services/account-orders";

export const metadata: Metadata = {
  title: "My Orders",
  description: "View and track your Ramgarh की Tokrie order history.",
};

const ORDER_TABS: Array<{ key: OrderListFilter; label: string }> = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled & Returned" },
];

function normalizeFilter(raw?: string | string[]): OrderListFilter {
  const val = Array.isArray(raw) ? raw[0] : raw;
  if (val === "active" || val === "delivered" || val === "cancelled") {
    return val;
  }
  return "all";
}

function normalizePage(raw?: string | string[]): number {
  const val = Array.isArray(raw) ? raw[0] : raw;
  const num = Number(val);
  return Number.isInteger(num) && num >= 1 ? num : 1;
}

function buildOrdersHref(filter: OrderListFilter, page: number): string {
  const params = new URLSearchParams();
  if (filter !== "all") {
    params.set("filter", filter);
  }
  if (page > 1) {
    params.set("page", String(page));
  }
  const qs = params.toString();
  return qs ? `/account/orders?${qs}` : "/account/orders";
}

function formatPlacedDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

async function OrdersListContent({
  searchParams,
}: {
  searchParams: Promise<{
    filter?: string | string[];
    status?: string | string[];
    page?: string | string[];
  }>;
}) {
  const [sp, user] = await Promise.all([
    searchParams,
    requireUserPage("/account/orders"),
  ]);

  const filter = normalizeFilter(sp.filter ?? sp.status);
  const page = normalizePage(sp.page);
  const result = await listCustomerOrders(user.id, { filter, page, pageSize: 10 });

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "My Account", href: "/account" },
          { label: "Orders" },
        ]}
      />

      <div className="border-b border-beige-300 pb-5">
        <p className="text-eyebrow text-terracotta-600">Order History</p>
        <h1 className="text-h1 text-ink-900">Your Orders</h1>
        <p className="mt-1 text-sm text-ink-600">
          {result.total} {result.total === 1 ? "order" : "orders"}
        </p>
      </div>

      <nav
        aria-label="Order status filters"
        className="flex flex-wrap gap-2"
      >
        {ORDER_TABS.map((tab) => {
          const active = result.filter === tab.key;
          return (
            <Link
              key={tab.key}
              href={buildOrdersHref(tab.key, 1)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 items-center rounded-[var(--radius-md)] border px-4 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "border-forest-700 bg-forest-700 text-cream-50"
                  : "border-beige-300 bg-cream-50 text-ink-900 hover:bg-beige-200",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {result.orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title={
            result.filter === "all"
              ? "No orders placed yet"
              : "No matching orders"
          }
          description={
            result.filter === "all"
              ? "Explore local groceries, crafts, and foods from Ramgarh producers."
              : "Try another filter tab to view your other orders."
          }
          actionLabel={result.filter === "all" ? "Explore Shop" : "Show All Orders"}
          actionHref={result.filter === "all" ? "/shop" : "/account/orders"}
        />
      ) : (
        <div className="space-y-4">
          {result.orders.map((order) => (
            <article
              key={order.id}
              className="space-y-4 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-beige-300 pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="font-display text-lg text-ink-900 hover:text-forest-700 hover:underline"
                    >
                      {order.orderNumber}
                    </Link>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="text-xs text-ink-600">
                    Placed on {formatPlacedDate(order.placedAt)} ·{" "}
                    {order.itemCount}{" "}
                    {order.itemCount === 1 ? "item" : "items"}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">
                    {order.paymentMethod === "cod"
                      ? "Cash on Delivery"
                      : "Online (Razorpay)"}
                  </Badge>
                  <StatusBadge status={order.paymentStatus} />
                </div>
              </div>

              <ul className="divide-y divide-beige-300/60 text-sm">
                {order.items.slice(0, 3).map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                  >
                    <span className="text-ink-900">
                      <span className="font-medium">{item.productName}</span>{" "}
                      <span className="text-xs text-ink-600">
                        ({item.variantName} × {item.quantity})
                      </span>
                    </span>
                    <Price pricePaise={item.lineTotalPaise} size="sm" />
                  </li>
                ))}
                {order.items.length > 3 ? (
                  <li className="pt-2 text-xs text-ink-600">
                    + {order.items.length - 3} more{" "}
                    {order.items.length - 3 === 1 ? "item" : "items"}
                  </li>
                ) : null}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-beige-300 pt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-medium text-ink-600 uppercase">
                    Total
                  </span>
                  <Price pricePaise={order.totalPaise} size="md" />
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/account/orders/${order.id}/invoice`}>
                      Invoice
                    </Link>
                  </Button>
                  <Button asChild variant="primary" size="sm">
                    <Link href={`/account/orders/${order.id}`}>
                      View &amp; Track
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          ))}

          <Pagination
            currentPage={result.page}
            totalPages={result.totalPages}
            buildHref={(p) => buildOrdersHref(result.filter, p)}
            className="pt-2"
          />
        </div>
      )}
    </div>
  );
}

export default function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    filter?: string | string[];
    status?: string | string[];
    page?: string | string[];
  }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-14 w-1/2" />
          <Skeleton className="h-10 w-80" />
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      }
    >
      <OrdersListContent searchParams={searchParams} />
    </Suspense>
  );
}

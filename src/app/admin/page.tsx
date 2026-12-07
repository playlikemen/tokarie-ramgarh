import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Clock,
  IndianRupee,
  Package,
  ShoppingBag,
  Users,
} from "lucide-react";
import {
  AdminGlobalSearch,
  DashboardChartsGrid,
  DashboardRangePicker,
} from "@/components/admin/dashboard-charts";
import { StatCard } from "@/components/admin/stat-card";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatINR } from "@/lib/money";
import { requireStaffPage } from "@/server/auth/guards";
import { assertCan, can } from "@/server/rbac/can";
import {
  type AnalyticsRange,
  getDashboardAnalytics,
} from "@/server/services/analytics";

export const metadata: Metadata = {
  title: "Admin Dashboard",
};

function formatIstDateInput(date: Date): string {
  const ist = new Date(date.getTime() + 19_800_000);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const d = String(ist.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatShortIstTimestamp(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(date));
}

async function DashboardContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<{
    range?: string;
    from?: string;
    to?: string;
  }>;
}) {
  const [ctx, sp] = await Promise.all([
    requireStaffPage(),
    searchParamsPromise,
  ]);
  assertCan(ctx, "dashboard.view");

  const rangeParam: AnalyticsRange =
    sp.range === "7d" ||
    sp.range === "30d" ||
    sp.range === "90d" ||
    sp.range === "custom"
      ? sp.range
      : "30d";

  const includeCustomerPii = can(ctx, "customers.read_pii");
  const canReadOrders = can(ctx, "orders.read");
  const canReadProducts = can(ctx, "products.read");
  const canReadInventory = can(ctx, "inventory.read");
  const canReadCustomers = can(ctx, "customers.read");
  const canWriteContent = can(ctx, "content.write");

  const analytics = await getDashboardAnalytics({
    range: rangeParam,
    from: sp.from,
    to: sp.to,
    includePii: includeCustomerPii,
  });

  const fromDisplay = sp.from ?? formatIstDateInput(analytics.periodStart);
  const toDisplay = sp.to ?? formatIstDateInput(analytics.periodEnd);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Breadcrumbs items={[{ label: "Admin" }, { label: "Dashboard" }]} />
          <h1 className="text-h2 mt-1 text-ink-900">Marketplace Overview</h1>
          <p className="text-xs text-ink-600">
            Showing {fromDisplay} to {toDisplay} (IST)
          </p>
        </div>

        <DashboardRangePicker
          range={analytics.range}
          from={fromDisplay}
          to={toDisplay}
        />
      </div>

      <AdminGlobalSearch />

      {analytics.placeholderContentCount > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-warning-600/30 bg-warning-100/70 px-4 py-3 text-sm text-ink-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0 text-warning-600"
              aria-hidden="true"
            />
            <p>
              <strong className="font-semibold">
                {analytics.placeholderContentCount} content page(s)
              </strong>{" "}
              still contain{" "}
              <code className="rounded bg-cream-50 px-1.5 py-0.5 text-xs font-semibold">
                [[REPLACE BEFORE LAUNCH]]
              </code>{" "}
              placeholder copy. Replace all legal and brand copy before launch.
            </p>
          </div>
          {canWriteContent ? (
            <Button asChild size="sm" variant="outline">
              <Link href="/admin/content">Review Content Pages</Link>
            </Button>
          ) : null}
        </div>
      ) : null}

      {/* KPI Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Paid Revenue"
          value={formatINR(analytics.paidRevenuePaise)}
          deltaPercent={analytics.paidRevenueDeltaPercent}
          hint="Paid orders only"
          icon={IndianRupee}
        />
        <StatCard
          label="Orders in Period"
          value={String(analytics.totalOrders)}
          deltaPercent={analytics.totalOrdersDeltaPercent}
          hint={`Today (IST): ${analytics.todaysOrdersIst}`}
          icon={ShoppingBag}
          href={canReadOrders ? "/admin/orders" : undefined}
        />
        <StatCard
          label="Pending Fulfilment"
          value={String(analytics.pendingOrdersCount)}
          hint="Placed, confirmed, processing, packed"
          icon={Clock}
          href={canReadOrders ? "/admin/orders" : undefined}
        />
        <StatCard
          label="Delivered Orders"
          value={String(analytics.deliveredOrdersCount)}
          deltaPercent={analytics.deliveredOrdersDeltaPercent}
          hint="In selected period"
          icon={CheckCircle2}
        />
        <StatCard
          label="Customers"
          value={String(analytics.customersCount)}
          deltaPercent={analytics.customersDeltaPercent}
          hint={`+${analytics.newCustomersCount} new in period`}
          icon={Users}
          href={canReadCustomers ? "/admin/customers" : undefined}
        />
        <StatCard
          label="Active Products"
          value={String(analytics.activeProductsCount)}
          hint="Live on storefront"
          icon={Package}
          href={canReadProducts ? "/admin/products?status=active" : undefined}
        />
        <StatCard
          label="Low Stock Variants"
          value={String(analytics.lowStockVariantsCount)}
          hint="At or below threshold"
          icon={Boxes}
          href={canReadInventory ? "/admin/inventory?status=low" : undefined}
        />
        <StatCard
          label="Out of Stock Variants"
          value={String(analytics.outOfStockVariantsCount)}
          hint="0 units available"
          icon={AlertTriangle}
          href={canReadInventory ? "/admin/inventory?status=out" : undefined}
        />
      </div>

      {/* Charts */}
      <DashboardChartsGrid
        revenueByDay={analytics.revenueByDay}
        ordersByDay={analytics.ordersByDay}
        revenueByCategory={analytics.revenueByCategory}
      />

      {/* Operational Lists */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Orders */}
        <section className="space-y-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg text-ink-900">
                Recent Orders
              </h2>
              <p className="text-xs text-ink-600">Latest 8 marketplace orders</p>
            </div>
            {canReadOrders ? (
              <Link
                href="/admin/orders"
                className="text-xs font-semibold text-forest-700 hover:underline underline-offset-4"
              >
                View all →
              </Link>
            ) : null}
          </div>

          {analytics.recentOrders.length === 0 ? (
            <p className="rounded-[var(--radius-sm)] border border-dashed border-beige-300 bg-beige-200/30 py-8 text-center text-sm text-ink-500">
              No orders placed yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analytics.recentOrders.map((ord) => (
                  <TableRow key={ord.id}>
                    <TableCell>
                      {canReadOrders ? (
                        <Link
                          href={`/admin/orders/${ord.id}`}
                          className="font-semibold text-forest-700 hover:underline"
                        >
                          {ord.orderNumber}
                        </Link>
                      ) : (
                        <span className="font-semibold text-ink-900">
                          {ord.orderNumber}
                        </span>
                      )}
                      <p className="text-xs text-ink-600">
                        {ord.contactName} ·{" "}
                        {formatShortIstTimestamp(ord.placedAt)}
                      </p>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={ord.status} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={ord.paymentStatus} />
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatINR(ord.totalPaise)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>

        {/* Low Stock Alerts */}
        <section className="space-y-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg text-ink-900">
                Stock Alerts
              </h2>
              <p className="text-xs text-ink-600">
                Variants at or below their low-stock threshold
              </p>
            </div>
            {canReadInventory ? (
              <Link
                href="/admin/inventory?status=low"
                className="text-xs font-semibold text-forest-700 hover:underline underline-offset-4"
              >
                Manage inventory →
              </Link>
            ) : null}
          </div>

          {analytics.lowStockItems.length === 0 ? (
            <p className="rounded-[var(--radius-sm)] border border-dashed border-beige-300 bg-beige-200/30 py-8 text-center text-sm text-ink-500">
              All active variants are above their low-stock thresholds.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product / SKU</TableHead>
                  <TableHead className="text-right">Available</TableHead>
                  <TableHead className="text-right">Threshold</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analytics.lowStockItems.map((item) => (
                  <TableRow key={item.variantId}>
                    <TableCell>
                      <Link
                        href={
                          canReadInventory
                            ? `/admin/inventory?q=${encodeURIComponent(item.sku)}`
                            : `/admin/products/${item.productId}`
                        }
                        className="font-medium text-ink-900 hover:text-forest-700 hover:underline"
                      >
                        {item.productName}
                      </Link>
                      <p className="text-xs text-ink-600">
                        {item.variantName} · {item.sku}
                      </p>
                    </TableCell>
                    <TableCell className="text-right">
                      {item.available <= 0 ? (
                        <Badge variant="danger">0 left</Badge>
                      ) : (
                        <Badge variant="warning">{item.available} left</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-ink-600">
                      {item.lowStockThreshold}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>

        {/* Top Products */}
        <section className="space-y-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
          <div>
            <h2 className="font-display text-lg text-ink-900">
              Top Products (Paid)
            </h2>
            <p className="text-xs text-ink-600">
              Top 5 products by paid revenue in the selected period
            </p>
          </div>

          {analytics.topProducts.length === 0 ? (
            <p className="rounded-[var(--radius-sm)] border border-dashed border-beige-300 bg-beige-200/30 py-8 text-center text-sm text-ink-500">
              No paid product sales in this period yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Units</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analytics.topProducts.map((prod) => (
                  <TableRow key={prod.productId}>
                    <TableCell>
                      {canReadProducts ? (
                        <Link
                          href={`/admin/products/${prod.productId}`}
                          className="font-medium text-ink-900 hover:text-forest-700 hover:underline"
                        >
                          {prod.productName}
                        </Link>
                      ) : (
                        <span className="font-medium text-ink-900">
                          {prod.productName}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">{prod.unitsSold}</TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatINR(prod.revenuePaise)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>

        {/* Recent Customer Registrations */}
        <section className="space-y-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg text-ink-900">
                Recent Registrations
              </h2>
              <p className="text-xs text-ink-600">
                Latest 5 customer signups
                {!includeCustomerPii ? " (emails masked)" : ""}
              </p>
            </div>
            {canReadCustomers ? (
              <Link
                href="/admin/customers"
                className="text-xs font-semibold text-forest-700 hover:underline underline-offset-4"
              >
                Directory →
              </Link>
            ) : null}
          </div>

          {analytics.recentRegistrations.length === 0 ? (
            <p className="rounded-[var(--radius-sm)] border border-dashed border-beige-300 bg-beige-200/30 py-8 text-center text-sm text-ink-500">
              No customer registrations recorded yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-right">Joined</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {analytics.recentRegistrations.map((cust) => (
                  <TableRow key={cust.id}>
                    <TableCell className="font-medium text-ink-900">
                      {cust.name}
                    </TableCell>
                    <TableCell className="text-xs text-ink-600">
                      {cust.email}
                    </TableCell>
                    <TableCell className="text-right text-xs text-ink-600">
                      {formatShortIstTimestamp(cust.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>
      </div>
    </div>
  );
}

export default function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-12 w-72" />
          <Skeleton className="h-11 max-w-xl" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <Skeleton key={idx} className="h-32 w-full" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-80 w-full" />
            <Skeleton className="h-80 w-full" />
          </div>
        </div>
      }
    >
      <DashboardContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}

"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CalendarRange,
  Package,
  Search,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import { ChartCard } from "@/components/admin/chart-card";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { globalAdminSearchAction } from "@/server/actions/admin/search";
import type { AdminGlobalSearchResult } from "@/server/services/admin-search";
import type {
  AnalyticsRange,
  OrdersByDayPoint,
  RevenueByCategoryItem,
  RevenueByDayPoint,
} from "@/server/services/analytics";

function formatShortDate(ymd: string): string {
  const parts = ymd.split("-");
  if (parts.length !== 3) return ymd;
  const dt = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(dt);
}

const LazyRevenueByDayPlot = dynamic(
  async () => {
    const rc = await import("recharts");
    return function RevenueByDayPlot({ data }: { data: RevenueByDayPoint[] }) {
      const chartData = data.map((d) => ({
        ...d,
        label: formatShortDate(d.date),
        revenueRupees: Math.round(d.revenuePaise / 100),
      }));

      return (
        <rc.ResponsiveContainer width="100%" height={260}>
          <rc.AreaChart
            data={chartData}
            margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
          >
            <rc.CartesianGrid stroke="#E2D8C3" strokeDasharray="3 3" vertical={false} />
            <rc.XAxis
              dataKey="label"
              tick={{ fill: "#5C6057", fontSize: 12 }}
              axisLine={{ stroke: "#E2D8C3" }}
              tickLine={false}
            />
            <rc.YAxis
              tick={{ fill: "#5C6057", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`}
            />
            <rc.Tooltip
              contentStyle={{
                backgroundColor: "#FDFBF6",
                borderColor: "#E2D8C3",
                borderRadius: "8px",
                fontSize: "12px",
                color: "#252923",
              }}
              formatter={(value, _name, item) => {
                const payload = item?.payload as
                  | { revenuePaise?: number; ordersCount?: number }
                  | undefined;
                const formatted =
                  typeof payload?.revenuePaise === "number"
                    ? formatINR(payload.revenuePaise)
                    : typeof value === "number"
                      ? `₹${value.toLocaleString("en-IN")}`
                      : String(value ?? "");
                const count = payload?.ordersCount ?? 0;
                return [`${formatted} (${count} paid orders)`, "Paid Revenue"];
              }}
            />
            <rc.Area
              type="monotone"
              dataKey="revenueRupees"
              stroke="#174C37"
              strokeWidth={2}
              fill="#E3EEE7"
              fillOpacity={0.85}
            />
          </rc.AreaChart>
        </rc.ResponsiveContainer>
      );
    };
  },
  { ssr: false, loading: () => <Skeleton className="h-[260px] w-full" /> },
);

const LazyOrdersByDayPlot = dynamic(
  async () => {
    const rc = await import("recharts");
    return function OrdersByDayPlot({ data }: { data: OrdersByDayPoint[] }) {
      const chartData = data.map((d) => ({
        ...d,
        label: formatShortDate(d.date),
      }));

      return (
        <rc.ResponsiveContainer width="100%" height={260}>
          <rc.BarChart
            data={chartData}
            margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
          >
            <rc.CartesianGrid stroke="#E2D8C3" strokeDasharray="3 3" vertical={false} />
            <rc.XAxis
              dataKey="label"
              tick={{ fill: "#5C6057", fontSize: 12 }}
              axisLine={{ stroke: "#E2D8C3" }}
              tickLine={false}
            />
            <rc.YAxis
              allowDecimals={false}
              tick={{ fill: "#5C6057", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <rc.Tooltip
              contentStyle={{
                backgroundColor: "#FDFBF6",
                borderColor: "#E2D8C3",
                borderRadius: "8px",
                fontSize: "12px",
                color: "#252923",
              }}
            />
            <rc.Bar
              dataKey="ordersCount"
              name="Total Orders"
              fill="#3F7A5F"
              radius={[4, 4, 0, 0]}
            />
            <rc.Bar
              dataKey="paidOrdersCount"
              name="Paid Orders"
              fill="#D97745"
              radius={[4, 4, 0, 0]}
            />
          </rc.BarChart>
        </rc.ResponsiveContainer>
      );
    };
  },
  { ssr: false, loading: () => <Skeleton className="h-[260px] w-full" /> },
);

const LazyCategoryRevenuePlot = dynamic(
  async () => {
    const rc = await import("recharts");
    return function CategoryRevenuePlot({
      data,
    }: {
      data: RevenueByCategoryItem[];
    }) {
      const top = data.slice(0, 8).map((c) => ({
        ...c,
        shortName:
          c.categoryName.length > 20
            ? `${c.categoryName.slice(0, 18)}…`
            : c.categoryName,
        revenueRupees: Math.round(c.revenuePaise / 100),
      }));

      return (
        <rc.ResponsiveContainer width="100%" height={260}>
          <rc.BarChart
            data={top}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 16, bottom: 0 }}
          >
            <rc.CartesianGrid stroke="#E2D8C3" strokeDasharray="3 3" horizontal={false} />
            <rc.XAxis
              type="number"
              tick={{ fill: "#5C6057", fontSize: 12 }}
              axisLine={{ stroke: "#E2D8C3" }}
              tickLine={false}
              tickFormatter={(v) => `₹${Number(v).toLocaleString("en-IN")}`}
            />
            <rc.YAxis
              type="category"
              dataKey="shortName"
              width={130}
              tick={{ fill: "#252923", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <rc.Tooltip
              contentStyle={{
                backgroundColor: "#FDFBF6",
                borderColor: "#E2D8C3",
                borderRadius: "8px",
                fontSize: "12px",
                color: "#252923",
              }}
              formatter={(value, _name, item) => {
                const payload = item?.payload as
                  | { revenuePaise?: number; unitsSold?: number }
                  | undefined;
                const formatted =
                  typeof payload?.revenuePaise === "number"
                    ? formatINR(payload.revenuePaise)
                    : `₹${Number(value ?? 0).toLocaleString("en-IN")}`;
                return [
                  `${formatted} · ${payload?.unitsSold ?? 0} units`,
                  "Category Revenue",
                ];
              }}
            />
            <rc.Bar
              dataKey="revenueRupees"
              fill="#174C37"
              radius={[0, 4, 4, 0]}
            />
          </rc.BarChart>
        </rc.ResponsiveContainer>
      );
    };
  },
  { ssr: false, loading: () => <Skeleton className="h-[260px] w-full" /> },
);

export function DashboardRangePicker({
  range,
  from,
  to,
}: {
  range: AnalyticsRange;
  from: string;
  to: string;
}) {
  const router = useRouter();
  const [showCustom, setShowCustom] = useState(range === "custom");
  const [fromVal, setFromVal] = useState(from);
  const [toVal, setToVal] = useState(to);

  function selectPreset(preset: "7d" | "30d" | "90d") {
    setShowCustom(false);
    router.push(`/admin?range=${preset}`);
  }

  function applyCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!fromVal || !toVal) return;
    router.push(
      `/admin?range=custom&from=${encodeURIComponent(fromVal)}&to=${encodeURIComponent(toVal)}`,
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        role="group"
        aria-label="Analytics date range"
        className="inline-flex flex-wrap items-center gap-1 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-1"
      >
        {(
          [
            { key: "7d", label: "7 days" },
            { key: "30d", label: "30 days" },
            { key: "90d", label: "90 days" },
          ] as const
        ).map((item) => (
          <Button
            key={item.key}
            type="button"
            size="sm"
            variant={range === item.key && !showCustom ? "primary" : "ghost"}
            onClick={() => selectPreset(item.key)}
            className="min-h-8 px-3 text-xs"
          >
            {item.label}
          </Button>
        ))}
        <Button
          type="button"
          size="sm"
          variant={range === "custom" || showCustom ? "primary" : "ghost"}
          onClick={() => setShowCustom((prev) => !prev)}
          className="min-h-8 px-3 text-xs"
        >
          <CalendarRange className="size-3.5" aria-hidden="true" />
          <span>Custom</span>
        </Button>
      </div>

      {showCustom ? (
        <form
          onSubmit={applyCustom}
          className="flex flex-wrap items-center gap-2 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-1.5"
        >
          <label className="sr-only" htmlFor="analytics-from">
            From date
          </label>
          <Input
            id="analytics-from"
            type="date"
            value={fromVal}
            onChange={(e) => setFromVal(e.target.value)}
            required
            className="min-h-8 w-auto py-1 text-xs"
          />
          <span className="text-xs text-ink-600">to</span>
          <label className="sr-only" htmlFor="analytics-to">
            To date
          </label>
          <Input
            id="analytics-to"
            type="date"
            value={toVal}
            onChange={(e) => setToVal(e.target.value)}
            required
            className="min-h-8 w-auto py-1 text-xs"
          />
          <Button type="submit" size="sm" variant="secondary" className="min-h-8 text-xs">
            Apply
          </Button>
        </form>
      ) : null}
    </div>
  );
}

export function AdminGlobalSearch() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<AdminGlobalSearchResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setErrorMsg(null);
      const res = await globalAdminSearchAction({ q: clean });
      if (cancelled) return;
      setLoading(false);
      if (res.ok) {
        setResult(res.data);
      } else {
        setErrorMsg(res.error.message);
      }
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const hasAnyResult =
    Boolean(result) &&
    (result!.orders.length > 0 ||
      result!.products.length > 0 ||
      result!.customers.length > 0);

  return (
    <div className="relative w-full max-w-xl">
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3 size-4 text-ink-500"
          aria-hidden="true"
        />
        <Input
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            setOpen(true);
            if (next.trim().length < 2) {
              setResult(null);
              setErrorMsg(null);
              setLoading(false);
            }
          }}
          placeholder="Search orders (#TR-...), products, SKUs, or customers..."
          aria-label="Global admin search"
          className="pr-9 pl-9"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setResult(null);
              setErrorMsg(null);
              setLoading(false);
              setOpen(false);
            }}
            aria-label="Clear admin search"
            className="absolute right-2.5 rounded p-1 text-ink-500 hover:bg-beige-200 hover:text-ink-900"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {open && query.trim().length >= 2 ? (
        <div className="absolute right-0 left-0 z-40 mt-2 max-h-96 overflow-y-auto rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-3 shadow-[var(--shadow-sheet)]">
          <div className="mb-2 flex items-center justify-between border-b border-beige-300 pb-2 text-xs text-ink-600">
            <span>
              {loading ? "Searching records..." : `Matches for "${query.trim()}"`}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="font-medium text-forest-700 hover:underline"
            >
              Close
            </button>
          </div>

          {errorMsg ? (
            <p className="py-3 text-xs font-medium text-danger-600">
              {errorMsg}
            </p>
          ) : loading ? (
            <div className="space-y-2 py-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : !hasAnyResult ? (
            <p className="py-4 text-center text-xs text-ink-600">
              No matching orders, products, SKUs, or customers found within your
              role permissions.
            </p>
          ) : (
            <div className="space-y-4 text-sm">
              {result!.orders.length > 0 ? (
                <div>
                  <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase">
                    <ShoppingBag className="size-3.5" aria-hidden="true" />
                    Orders
                  </p>
                  <ul className="space-y-1">
                    {result!.orders.map((ord) => (
                      <li key={ord.id}>
                        <Link
                          href={`/admin/orders/${ord.id}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 hover:bg-beige-200/70"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-ink-900">
                              {ord.orderNumber}
                            </p>
                            <p className="truncate text-xs text-ink-600">
                              {ord.customerLabel}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <StatusBadge status={ord.status} />
                            <span className="text-xs font-semibold tabular-nums text-ink-900">
                              {formatINR(ord.totalPaise)}
                            </span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {result!.products.length > 0 ? (
                <div>
                  <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase">
                    <Package className="size-3.5" aria-hidden="true" />
                    Products &amp; SKUs
                  </p>
                  <ul className="space-y-1">
                    {result!.products.map((prod) => (
                      <li key={prod.id}>
                        <Link
                          href={`/admin/products/${prod.id}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 hover:bg-beige-200/70"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink-900">
                              {prod.name}
                            </p>
                            {prod.matchedSku ? (
                              <p className="text-xs text-ink-600">
                                SKU: {prod.matchedSku}
                              </p>
                            ) : null}
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <StatusBadge status={prod.status} />
                            <span className="text-xs font-semibold tabular-nums text-ink-900">
                              {formatINR(prod.minPricePaise)}
                            </span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {result!.customers.length > 0 ? (
                <div>
                  <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-[0.04em] text-ink-600 uppercase">
                    <Users className="size-3.5" aria-hidden="true" />
                    Customers
                  </p>
                  <ul className="space-y-1">
                    {result!.customers.map((cust) => (
                      <li key={cust.id}>
                        <Link
                          href={`/admin/customers/${cust.id}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2.5 py-2 hover:bg-beige-200/70"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink-900">
                              {cust.name}
                            </p>
                            <p className="truncate text-xs text-ink-600">
                              {cust.email}
                              {cust.phone ? ` · ${cust.phone}` : ""}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            {cust.piiMasked ? (
                              <Badge variant="outline">Masked PII</Badge>
                            ) : null}
                            <StatusBadge status={cust.status} />
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

export function DashboardChartsGrid({
  revenueByDay,
  ordersByDay,
  revenueByCategory,
}: {
  revenueByDay: RevenueByDayPoint[];
  ordersByDay: OrdersByDayPoint[];
  revenueByCategory: RevenueByCategoryItem[];
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ChartCard
        title="Paid Revenue Over Time"
        subtitle="Daily paid revenue (IST). Excludes unpaid, failed, cancelled, and refunded orders."
        isEmpty={revenueByDay.length === 0}
        emptyMessage="No paid orders recorded in this date range."
        tableFallback={
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date (IST)</TableHead>
                <TableHead className="text-right">Paid Orders</TableHead>
                <TableHead className="text-right">Paid Revenue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {revenueByDay.map((row) => (
                <TableRow key={row.date}>
                  <TableCell>{row.date}</TableCell>
                  <TableCell className="text-right">{row.ordersCount}</TableCell>
                  <TableCell className="text-right font-medium">
                    {formatINR(row.revenuePaise)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        }
      >
        <LazyRevenueByDayPlot data={revenueByDay} />
      </ChartCard>

      <ChartCard
        title="Orders Over Time"
        subtitle="Total placed orders compared with paid orders per day (IST)."
        isEmpty={ordersByDay.length === 0}
        emptyMessage="No orders placed in this date range."
        tableFallback={
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date (IST)</TableHead>
                <TableHead className="text-right">Total Orders</TableHead>
                <TableHead className="text-right">Paid Orders</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ordersByDay.map((row) => (
                <TableRow key={row.date}>
                  <TableCell>{row.date}</TableCell>
                  <TableCell className="text-right">{row.ordersCount}</TableCell>
                  <TableCell className="text-right">
                    {row.paidOrdersCount}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        }
      >
        <LazyOrdersByDayPlot data={ordersByDay} />
      </ChartCard>

      <ChartCard
        title="Category Performance"
        subtitle="Paid item revenue across categories in the selected period."
        isEmpty={revenueByCategory.length === 0}
        emptyMessage="No paid category sales recorded in this date range."
        className="lg:col-span-2"
        tableFallback={
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Units Sold</TableHead>
                <TableHead className="text-right">Paid Orders</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {revenueByCategory.map((row) => (
                <TableRow key={row.categoryId}>
                  <TableCell className="font-medium">
                    {row.categoryName}
                  </TableCell>
                  <TableCell className="text-right">{row.unitsSold}</TableCell>
                  <TableCell className="text-right">{row.ordersCount}</TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatINR(row.revenuePaise)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        }
      >
        <LazyCategoryRevenuePlot data={revenueByCategory} />
      </ChartCard>
    </div>
  );
}

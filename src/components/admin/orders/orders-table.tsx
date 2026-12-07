"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Download, PackageCheck, Search, ShoppingBag, X } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/admin/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { Price } from "@/components/shared/price";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { bulkMarkOrdersPackedAction } from "@/server/actions/admin/orders";
import {
  ORDER_PAYMENT_STATUS_VALUES,
  ORDER_STATUS_VALUES,
} from "@/server/validators/admin-orders";

export interface SerializedAdminOrderRow {
  id: string;
  orderNumber: string;
  userId: string;
  status: string;
  paymentMethod: "cod" | "razorpay";
  paymentStatus: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  pincode: string;
  city: string;
  itemCount: number;
  totalPaise: number;
  placedAt: string;
}

export interface OrdersTableFilters {
  q: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  customerId: string;
  from: string;
  to: string;
}

interface OrdersTableProps {
  rows: SerializedAdminOrderRow[];
  total: number;
  page: number;
  pageSize: number;
  sort: string;
  sortDir: "asc" | "desc";
  filters: OrdersTableFilters;
  canReadPii: boolean;
  canUpdateStatus: boolean;
  canExport: boolean;
  canReadCustomers: boolean;
}

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

function formatStatusLabel(status: string): string {
  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function buildOrdersQueryString(
  filters: OrdersTableFilters,
  patch?: {
    page?: number;
    pageSize?: number;
    sort?: string;
    sortDir?: "asc" | "desc";
  },
  extra?: { ids?: string[] },
): string {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status && filters.status !== "all") {
    params.set("status", filters.status);
  }
  if (filters.paymentStatus && filters.paymentStatus !== "all") {
    params.set("paymentStatus", filters.paymentStatus);
  }
  if (filters.paymentMethod && filters.paymentMethod !== "all") {
    params.set("paymentMethod", filters.paymentMethod);
  }
  if (filters.customerId) params.set("customerId", filters.customerId);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (patch?.sort) params.set("sort", patch.sort);
  if (patch?.sortDir) params.set("sortDir", patch.sortDir);
  if (patch?.page && patch.page > 1) params.set("page", String(patch.page));
  if (patch?.pageSize && patch.pageSize !== 20) {
    params.set("pageSize", String(patch.pageSize));
  }
  if (extra?.ids && extra.ids.length > 0) {
    params.set("ids", extra.ids.join(","));
  }
  return params.toString();
}

export function OrdersTable({
  rows,
  total,
  page,
  pageSize,
  sort,
  sortDir,
  filters,
  canReadPii,
  canUpdateStatus,
  canExport,
  canReadCustomers,
}: OrdersTableProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [q, setQ] = useState(filters.q);
  const [status, setStatus] = useState(filters.status);
  const [paymentStatus, setPaymentStatus] = useState(filters.paymentStatus);
  const [paymentMethod, setPaymentMethod] = useState(filters.paymentMethod);
  const [from, setFrom] = useState(filters.from);
  const [to, setTo] = useState(filters.to);

  function buildHref(patch: {
    page?: number;
    pageSize?: number;
    sort?: string;
    sortDir?: "asc" | "desc";
  }) {
    const qs = buildOrdersQueryString(filters, {
      sort: patch.sort ?? sort,
      sortDir: patch.sortDir ?? sortDir,
      page: patch.page ?? page,
      pageSize: patch.pageSize ?? pageSize,
    });
    return qs ? `/admin/orders?${qs}` : "/admin/orders";
  }

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    const qs = buildOrdersQueryString(
      {
        q: q.trim(),
        status,
        paymentStatus,
        paymentMethod,
        customerId: filters.customerId,
        from,
        to,
      },
      { sort, sortDir, page: 1, pageSize },
    );
    startTransition(() => {
      router.push(qs ? `/admin/orders?${qs}` : "/admin/orders");
    });
  }

  function resetFilters() {
    setQ("");
    setStatus("all");
    setPaymentStatus("all");
    setPaymentMethod("all");
    setFrom("");
    setTo("");
    startTransition(() => {
      router.push("/admin/orders");
    });
  }

  const exportQuery = buildOrdersQueryString(filters, { sort, sortDir });
  const exportHref = exportQuery
    ? `/api/admin/orders/export?${exportQuery}`
    : "/api/admin/orders/export";

  const columns: DataTableColumn<SerializedAdminOrderRow>[] = [
    {
      key: "orderNumber",
      label: "Order",
      sortKey: "orderNumber",
      render: (row) => (
        <div className="space-y-0.5">
          <Link
            href={`/admin/orders/${row.id}`}
            className="font-semibold text-forest-700 hover:underline underline-offset-4"
          >
            {row.orderNumber}
          </Link>
          <p className="text-xs text-ink-600 tabular-nums">
            {dateFormatter.format(new Date(row.placedAt))}
          </p>
        </div>
      ),
    },
    {
      key: "customer",
      label: "Customer & Delivery",
      render: (row) => (
        <div className="space-y-0.5">
          <p className="font-medium text-ink-900">
            {canReadCustomers ? (
              <Link
                href={`/admin/customers/${row.userId}`}
                className="hover:text-forest-700 hover:underline underline-offset-4"
              >
                {row.contactName}
              </Link>
            ) : (
              row.contactName
            )}
          </p>
          <p className="text-xs text-ink-600">
            {row.contactEmail} · {row.contactPhone}
          </p>
          <p className="text-xs text-ink-500">
            {row.city} ({row.pincode})
          </p>
        </div>
      ),
    },
    {
      key: "status",
      label: "Order Status",
      sortKey: "status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "payment",
      label: "Payment",
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={row.paymentStatus} />
          <Badge variant="outline" className="uppercase">
            {row.paymentMethod === "cod" ? "COD" : "Razorpay"}
          </Badge>
        </div>
      ),
    },
    {
      key: "items",
      label: "Items",
      align: "right",
      render: (row) => (
        <span className="tabular-nums text-ink-700">{row.itemCount}</span>
      ),
    },
    {
      key: "totalPaise",
      label: "Total",
      sortKey: "totalPaise",
      align: "right",
      render: (row) => <Price pricePaise={row.totalPaise} size="sm" />,
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (row) => (
        <div className="flex justify-end gap-2">
          <Button asChild variant="outline" size="xs">
            <Link href={`/admin/orders/${row.id}`}>View</Link>
          </Button>
          <Button asChild variant="ghost" size="xs">
            <Link href={`/admin/orders/${row.id}/invoice`}>Invoice</Link>
          </Button>
        </div>
      ),
    },
  ];

  const hasActiveFilters =
    Boolean(filters.q) ||
    filters.status !== "all" ||
    filters.paymentStatus !== "all" ||
    filters.paymentMethod !== "all" ||
    Boolean(filters.customerId) ||
    Boolean(filters.from) ||
    Boolean(filters.to);

  return (
    <div className="space-y-4">
      <form
        onSubmit={applyFilters}
        className="space-y-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4 shadow-[var(--shadow-card)]"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <label htmlFor="orders-search" className="sr-only">
              Search orders
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-500"
                aria-hidden="true"
              />
              <Input
                id="orders-search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={
                  canReadPii
                    ? "Search order #, customer, email, phone..."
                    : "Search order # or customer name..."
                }
                className="pl-9"
              />
            </div>
          </div>

          <div>
            <label htmlFor="orders-status" className="sr-only">
              Order Status
            </label>
            <select
              id="orders-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-sm text-ink-900 focus-visible:outline-2 focus-visible:outline-forest-700"
            >
              <option value="all">All Order Statuses</option>
              {ORDER_STATUS_VALUES.map((s) => (
                <option key={s} value={s}>
                  {formatStatusLabel(s)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="orders-payment-status" className="sr-only">
              Payment Status
            </label>
            <select
              id="orders-payment-status"
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
              className="min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-sm text-ink-900 focus-visible:outline-2 focus-visible:outline-forest-700"
            >
              <option value="all">All Payment Statuses</option>
              {ORDER_PAYMENT_STATUS_VALUES.map((ps) => (
                <option key={ps} value={ps}>
                  {formatStatusLabel(ps)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="orders-payment-method" className="sr-only">
              Payment Method
            </label>
            <select
              id="orders-payment-method"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-sm text-ink-900 focus-visible:outline-2 focus-visible:outline-forest-700"
            >
              <option value="all">All Payment Methods</option>
              <option value="cod">Cash on Delivery</option>
              <option value="razorpay">Razorpay Online</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Button type="submit" size="sm" loading={isPending}>
              Filter
            </Button>
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetFilters}
              >
                <X className="size-4" aria-hidden="true" />
                Reset
              </Button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-beige-300 pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="orders-from" className="text-xs font-medium text-ink-600">
                From
              </label>
              <Input
                id="orders-from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="min-h-9 w-auto py-1 text-xs"
              />
            </div>
            <div className="flex items-center gap-2">
              <label htmlFor="orders-to" className="text-xs font-medium text-ink-600">
                To
              </label>
              <Input
                id="orders-to"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="min-h-9 w-auto py-1 text-xs"
              />
            </div>
            {filters.customerId ? (
              <Badge variant="info">Filtered by Customer</Badge>
            ) : null}
          </div>

          {canExport ? (
            <Button asChild variant="outline" size="sm">
              <a href={exportHref}>
                <Download className="size-4" aria-hidden="true" />
                Export CSV
              </a>
            </Button>
          ) : null}
        </div>
      </form>

      <DataTable
        rows={rows}
        columns={columns}
        total={total}
        page={page}
        pageSize={pageSize}
        sort={sort}
        sortDir={sortDir}
        buildHref={buildHref}
        bulkActions={
          canUpdateStatus || canExport
            ? (selectedIds, clearSelection) => (
                <>
                  {canUpdateStatus ? (
                    <ConfirmDialog
                      trigger={
                        <Button type="button" size="sm">
                          <PackageCheck className="size-4" aria-hidden="true" />
                          Mark Packed
                        </Button>
                      }
                      title="Mark selected orders as packed?"
                      description={`This transitions selected orders currently in Confirmed or Processing status to Packed (moving Confirmed through Processing first) and logs history and audit entries.`}
                      confirmLabel="Mark Packed"
                      onConfirm={async () => {
                        const res = await bulkMarkOrdersPackedAction({
                          orderIds: selectedIds,
                        });
                        if (!res.ok) {
                          toast.error(res.error.message);
                          return;
                        }
                        const { updatedCount, skipped } = res.data;
                        if (updatedCount > 0) {
                          toast.success(
                            `Marked ${updatedCount} order(s) as packed.${skipped.length > 0 ? ` Skipped ${skipped.length} ineligible order(s).` : ""}`,
                          );
                        } else {
                          toast.error(
                            "No selected orders were eligible (must be Confirmed or Processing).",
                          );
                        }
                        clearSelection();
                        router.refresh();
                      }}
                    />
                  ) : null}
                  {canExport ? (
                    <Button asChild variant="outline" size="sm">
                      <a
                        href={`/api/admin/orders/export?${buildOrdersQueryString(
                          filters,
                          { sort, sortDir },
                          { ids: selectedIds },
                        )}`}
                      >
                        <Download className="size-4" aria-hidden="true" />
                        Export Selected CSV
                      </a>
                    </Button>
                  ) : null}
                </>
              )
            : undefined
        }
        emptyState={
          <EmptyState
            icon={ShoppingBag}
            title="No orders match your filters"
            description="Orders placed by customers will appear here. Try adjusting or clearing your filters."
            actionLabel={hasActiveFilters ? "Reset filters" : undefined}
            onAction={hasActiveFilters ? resetFilters : undefined}
          />
        }
      />
    </div>
  );
}

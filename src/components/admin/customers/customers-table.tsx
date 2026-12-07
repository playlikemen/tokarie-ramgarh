"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, Users, X } from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/admin/data-table";
import { EmptyState } from "@/components/shared/empty-state";
import { Price } from "@/components/shared/price";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface SerializedAdminCustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: "active" | "suspended";
  orderCount: number;
  totalSpendPaise: number;
  lastOrderAt: string | null;
  createdAt: string;
}

interface CustomersTableProps {
  rows: SerializedAdminCustomerRow[];
  total: number;
  page: number;
  pageSize: number;
  sort: string;
  sortDir: "asc" | "desc";
  filters: {
    q: string;
    status: string;
  };
  canReadPii: boolean;
}

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeZone: "Asia/Kolkata",
});

function buildQuery(
  filters: { q: string; status: string },
  patch?: {
    page?: number;
    pageSize?: number;
    sort?: string;
    sortDir?: "asc" | "desc";
  },
) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.status && filters.status !== "all") {
    params.set("status", filters.status);
  }
  if (patch?.sort) params.set("sort", patch.sort);
  if (patch?.sortDir) params.set("sortDir", patch.sortDir);
  if (patch?.page && patch.page > 1) params.set("page", String(patch.page));
  if (patch?.pageSize && patch.pageSize !== 20) {
    params.set("pageSize", String(patch.pageSize));
  }
  return params.toString();
}

export function CustomersTable({
  rows,
  total,
  page,
  pageSize,
  sort,
  sortDir,
  filters,
  canReadPii,
}: CustomersTableProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [q, setQ] = useState(filters.q);
  const [status, setStatus] = useState(filters.status);

  function buildHref(patch: {
    page?: number;
    pageSize?: number;
    sort?: string;
    sortDir?: "asc" | "desc";
  }) {
    const qs = buildQuery(filters, {
      sort: patch.sort ?? sort,
      sortDir: patch.sortDir ?? sortDir,
      page: patch.page ?? page,
      pageSize: patch.pageSize ?? pageSize,
    });
    return qs ? `/admin/customers?${qs}` : "/admin/customers";
  }

  function handleFilterSubmit(e: React.FormEvent) {
    e.preventDefault();
    const qs = buildQuery(
      { q: q.trim(), status },
      { sort, sortDir, page: 1, pageSize },
    );
    startTransition(() => {
      router.push(qs ? `/admin/customers?${qs}` : "/admin/customers");
    });
  }

  function resetFilters() {
    setQ("");
    setStatus("all");
    startTransition(() => {
      router.push("/admin/customers");
    });
  }

  const columns: DataTableColumn<SerializedAdminCustomerRow>[] = [
    {
      key: "name",
      label: "Customer",
      sortKey: "name",
      render: (row) => (
        <div className="space-y-0.5">
          <Link
            href={`/admin/customers/${row.id}`}
            className="font-semibold text-forest-700 hover:underline underline-offset-4"
          >
            {row.name}
          </Link>
          <p className="text-xs text-ink-500 tabular-nums">
            Joined {dateFormatter.format(new Date(row.createdAt))}
          </p>
        </div>
      ),
    },
    {
      key: "contact",
      label: "Contact",
      render: (row) => (
        <div className="space-y-0.5 text-xs text-ink-700">
          <p>{row.email}</p>
          <p className="text-ink-500 tabular-nums">
            {row.phone ?? "No phone"}
          </p>
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "orderCount",
      label: "Orders (Non-cancelled)",
      sortKey: "orderCount",
      align: "right",
      render: (row) => (
        <span className="tabular-nums text-ink-800">{row.orderCount}</span>
      ),
    },
    {
      key: "totalSpendPaise",
      label: "Spend (Non-cancelled)",
      sortKey: "totalSpendPaise",
      align: "right",
      render: (row) => <Price pricePaise={row.totalSpendPaise} size="sm" />,
    },
    {
      key: "lastOrderAt",
      label: "Last Order",
      sortKey: "lastOrderAt",
      render: (row) => (
        <span className="text-xs text-ink-600 tabular-nums">
          {row.lastOrderAt
            ? dateFormatter.format(new Date(row.lastOrderAt))
            : "No orders"}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      render: (row) => (
        <Button asChild variant="outline" size="xs">
          <Link href={`/admin/customers/${row.id}`}>View Profile</Link>
        </Button>
      ),
    },
  ];

  const hasActiveFilters = Boolean(filters.q) || filters.status !== "all";

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleFilterSubmit}
        className="flex flex-wrap items-center gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4 shadow-[var(--shadow-card)]"
      >
        <div className="min-w-60 flex-1">
          <label htmlFor="customers-search" className="sr-only">
            Search customers
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-500"
              aria-hidden="true"
            />
            <Input
              id="customers-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={
                canReadPii
                  ? "Search by name, email, or phone..."
                  : "Search by customer name..."
              }
              className="pl-9"
            />
          </div>
        </div>

        <div className="w-44">
          <label htmlFor="customers-status" className="sr-only">
            Customer Status
          </label>
          <select
            id="customers-status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-sm text-ink-900 focus-visible:outline-2 focus-visible:outline-forest-700"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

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
        emptyState={
          <EmptyState
            icon={Users}
            title="No customers found"
            description="Registered customer accounts will appear here."
            actionLabel={hasActiveFilters ? "Reset filters" : undefined}
            onAction={hasActiveFilters ? resetFilters : undefined}
          />
        }
      />
    </div>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  OrdersTable,
  type OrdersTableFilters,
  type SerializedAdminOrderRow,
} from "@/components/admin/orders/orders-table";
import { TableSkeleton } from "@/components/shared/skeletons";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import { listAdminOrders } from "@/server/services/admin-orders";
import { adminOrderListQuerySchema } from "@/server/validators/admin-orders";

export const metadata: Metadata = {
  title: "Admin Orders",
};

function firstString(
  val: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(val)) return val[0];
  return val;
}

async function AdminOrdersContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireStaffPage();
  if (!can(ctx, "orders.read")) {
    notFound();
  }

  const sp = await searchParams;
  const parsed = adminOrderListQuerySchema.safeParse({
    q: firstString(sp.q) || undefined,
    status: firstString(sp.status) || "all",
    paymentStatus: firstString(sp.paymentStatus) || "all",
    paymentMethod: firstString(sp.paymentMethod) || "all",
    customerId: firstString(sp.customerId) || undefined,
    from: firstString(sp.from) || undefined,
    to: firstString(sp.to) || undefined,
    sort: firstString(sp.sort) || "placedAt",
    sortDir: firstString(sp.sortDir) || "desc",
    page: firstString(sp.page) || 1,
    pageSize: firstString(sp.pageSize) || 20,
  });

  const query = parsed.success
    ? parsed.data
    : adminOrderListQuerySchema.parse({});

  const result = await listAdminOrders(ctx, query);

  const serializedRows: SerializedAdminOrderRow[] = result.rows.map((r) => ({
    ...r,
    placedAt: r.placedAt.toISOString(),
  }));

  const filters: OrdersTableFilters = {
    q: query.q ?? "",
    status: query.status ?? "all",
    paymentStatus: query.paymentStatus ?? "all",
    paymentMethod: query.paymentMethod ?? "all",
    customerId: query.customerId ?? "",
    from: query.from ?? "",
    to: query.to ?? "",
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl text-ink-900">Orders</h1>
        <p className="text-sm text-ink-600">
          Review orders, update fulfilment statuses, pack batches, and export
          reports.
        </p>
      </div>

      <OrdersTable
        rows={serializedRows}
        total={result.total}
        page={result.page}
        pageSize={result.pageSize}
        sort={query.sort ?? "placedAt"}
        sortDir={query.sortDir ?? "desc"}
        filters={filters}
        canReadPii={result.canReadPii}
        canUpdateStatus={result.canUpdateStatus}
        canExport={result.canExport}
        canReadCustomers={result.canReadCustomers}
      />
    </div>
  );
}

export default function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={8} cols={6} />}>
      <AdminOrdersContent searchParams={searchParams} />
    </Suspense>
  );
}

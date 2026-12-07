import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  CustomersTable,
  type SerializedAdminCustomerRow,
} from "@/components/admin/customers/customers-table";
import { TableSkeleton } from "@/components/shared/skeletons";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import { listAdminCustomers } from "@/server/services/admin-customers";
import { adminCustomerListQuerySchema } from "@/server/validators/admin-customers";

export const metadata: Metadata = {
  title: "Admin Customers",
};

function firstString(
  val: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(val)) return val[0];
  return val;
}

async function AdminCustomersContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireStaffPage();
  if (!can(ctx, "customers.read")) {
    notFound();
  }

  const sp = await searchParams;
  const parsed = adminCustomerListQuerySchema.safeParse({
    q: firstString(sp.q) || undefined,
    status: firstString(sp.status) || "all",
    sort: firstString(sp.sort) || "createdAt",
    sortDir: firstString(sp.sortDir) || "desc",
    page: firstString(sp.page) || 1,
    pageSize: firstString(sp.pageSize) || 20,
  });

  const query = parsed.success
    ? parsed.data
    : adminCustomerListQuerySchema.parse({});

  const result = await listAdminCustomers(ctx, query);

  const serializedRows: SerializedAdminCustomerRow[] = result.rows.map((r) => ({
    ...r,
    lastOrderAt: r.lastOrderAt ? r.lastOrderAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl text-ink-900">Customers</h1>
        <p className="text-sm text-ink-600">
          View customer order totals, account status, and support tools.
        </p>
      </div>

      <CustomersTable
        rows={serializedRows}
        total={result.total}
        page={result.page}
        pageSize={result.pageSize}
        sort={query.sort ?? "createdAt"}
        sortDir={query.sortDir ?? "desc"}
        filters={{
          q: query.q ?? "",
          status: query.status ?? "all",
        }}
        canReadPii={result.canReadPii}
      />
    </div>
  );
}

export default function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={8} cols={6} />}>
      <AdminCustomersContent searchParams={searchParams} />
    </Suspense>
  );
}

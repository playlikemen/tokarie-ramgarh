import type { Metadata } from "next";
import { Suspense } from "react";
import { SellersTable } from "@/components/admin/modules/sellers-table";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import {
  listAdminLocalityOptions,
  listAdminSellers,
} from "@/server/services/admin-sellers";

export const metadata: Metadata = {
  title: "Admin — Sellers",
};

type SearchParamsInput = Record<string, string | string[] | undefined>;

function readParam(sp: SearchParamsInput, key: string): string {
  const val = sp[key];
  return typeof val === "string" ? val : "";
}

async function SellersContent({
  searchParams,
}: {
  searchParams: Promise<SearchParamsInput>;
}) {
  const ctx = await requireStaffPage();
  if (!can(ctx, "sellers.write")) {
    return (
      <ErrorState
        title="Access Restricted"
        message={`Your role (${ctx.role.name}) does not include the "sellers.write" permission.`}
      />
    );
  }

  const sp = await searchParams;
  const q = readParam(sp, "q");
  const statusRaw = readParam(sp, "status");
  const status =
    statusRaw === "active" || statusRaw === "pending" || statusRaw === "inactive"
      ? statusRaw
      : "all";
  const verRaw = readParam(sp, "verification");
  const verification =
    verRaw === "verified" || verRaw === "unverified" || verRaw === "rejected"
      ? verRaw
      : "all";
  const demoRaw = readParam(sp, "isDemo");
  const isDemo = demoRaw === "true" || demoRaw === "false" ? demoRaw : "all";

  const sortRaw = readParam(sp, "sort");
  const sort =
    sortRaw === "businessName" ||
    sortRaw === "status" ||
    sortRaw === "verification" ||
    sortRaw === "createdAt"
      ? sortRaw
      : "createdAt";
  const sortDir = readParam(sp, "sortDir") === "asc" ? "asc" : "desc";
  const page = Math.max(1, Number.parseInt(readParam(sp, "page") || "1", 10) || 1);
  const pageSizeRaw = Number.parseInt(readParam(sp, "pageSize") || "20", 10);
  const pageSize =
    pageSizeRaw === 50 || pageSizeRaw === 100 ? pageSizeRaw : 20;

  const [data, localities] = await Promise.all([
    listAdminSellers({
      q,
      status,
      verification,
      isDemo,
      sort,
      sortDir,
      page,
      pageSize,
    }),
    listAdminLocalityOptions(),
  ]);

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Admin", href: "/admin" },
          { label: "Sellers" },
        ]}
      />
      <header className="space-y-1">
        <h1 className="text-h2 text-ink-900">Sellers</h1>
        <p className="text-sm text-ink-600">
          Create, verify, and manage Ramgarh producers, artisans, and local
          businesses.
        </p>
      </header>

      <SellersTable
        rows={data.rows}
        total={data.total}
        page={data.page}
        pageSize={data.pageSize}
        sort={sort}
        sortDir={sortDir}
        filters={{ q, status, verification, isDemo }}
        localities={localities}
      />
    </div>
  );
}

export default function AdminSellersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsInput>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <SellersContent searchParams={searchParams} />
    </Suspense>
  );
}

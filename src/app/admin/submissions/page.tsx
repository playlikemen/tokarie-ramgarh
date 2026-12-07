import type { Metadata } from "next";
import { Suspense } from "react";
import { SubmissionsQueue } from "@/components/admin/modules/submissions-queue";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import { listSellerSubmissions } from "@/server/services/admin-sellers";

export const metadata: Metadata = {
  title: "Admin — Seller Submissions",
};

type SearchParamsInput = Record<string, string | string[] | undefined>;

function readParam(sp: SearchParamsInput, key: string): string {
  const val = sp[key];
  return typeof val === "string" ? val : "";
}

async function SubmissionsContent({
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
  const statusRaw = readParam(sp, "status");
  const status =
    statusRaw === "approved" || statusRaw === "rejected" || statusRaw === "all"
      ? statusRaw
      : "pending";
  const page = Math.max(1, Number.parseInt(readParam(sp, "page") || "1", 10) || 1);

  const data = await listSellerSubmissions({
    status,
    page,
    pageSize: 20,
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Admin", href: "/admin" },
          { label: "Seller Submissions" },
        ]}
      />
      <header className="space-y-1">
        <h1 className="text-h2 text-ink-900">Seller Submissions</h1>
        <p className="text-sm text-ink-600">
          Review incoming business applications from Sell With Us. Approving
          creates a pending seller profile that remains private until activated.
        </p>
      </header>

      <SubmissionsQueue
        rows={data.rows}
        total={data.total}
        page={data.page}
        pageSize={data.pageSize}
        activeStatus={status}
        counts={data.counts}
      />
    </div>
  );
}

export default function AdminSubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsInput>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      }
    >
      <SubmissionsContent searchParams={searchParams} />
    </Suspense>
  );
}

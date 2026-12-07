import type { Metadata } from "next";
import { Suspense } from "react";
import { AuditLogsViewer } from "@/components/admin/modules/audit-logs-viewer";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import { listAdminAuditLogs } from "@/server/services/admin-audit";

export const metadata: Metadata = {
  title: "Admin — Audit Logs",
};

type SearchParamsInput = Record<string, string | string[] | undefined>;

function readParam(sp: SearchParamsInput, key: string): string {
  const val = sp[key];
  return typeof val === "string" ? val : "";
}

async function AuditLogsContent({
  searchParams,
}: {
  searchParams: Promise<SearchParamsInput>;
}) {
  const ctx = await requireStaffPage();
  if (!can(ctx, "audit.read")) {
    return (
      <ErrorState
        title="Access Restricted"
        message={`Your role (${ctx.role.name}) does not include the "audit.read" permission.`}
      />
    );
  }

  const sp = await searchParams;
  const actorUserId = readParam(sp, "actor") || "all";
  const action = readParam(sp, "action");
  const entityType = readParam(sp, "entity") || "all";
  const from = readParam(sp, "from");
  const to = readParam(sp, "to");
  const page = Math.max(1, Number.parseInt(readParam(sp, "page") || "1", 10) || 1);
  const pageSizeRaw = Number.parseInt(readParam(sp, "pageSize") || "20", 10);
  const pageSize =
    pageSizeRaw === 50 || pageSizeRaw === 100 ? pageSizeRaw : 20;

  const data = await listAdminAuditLogs({
    actorUserId,
    action,
    entityType,
    from,
    to,
    page,
    pageSize,
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Admin", href: "/admin" },
          { label: "Audit Logs" },
        ]}
      />
      <header className="space-y-1">
        <h1 className="text-h2 text-ink-900">Admin Audit Logs</h1>
        <p className="text-sm text-ink-600">
          Inspect redacted before/after snapshots for all administrative
          mutations.
        </p>
      </header>

      <AuditLogsViewer
        rows={data.rows}
        total={data.total}
        page={data.page}
        pageSize={data.pageSize}
        filters={{ actorUserId, action, entityType, from, to }}
        filterOptions={data.filterOptions}
      />
    </div>
  );
}

export default function AdminAuditLogsPage({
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
      <AuditLogsContent searchParams={searchParams} />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { RolesManager } from "@/components/admin/modules/roles-manager";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import { listRolesWithPermissions } from "@/server/services/admin-rbac";

export const metadata: Metadata = {
  title: "Admin — Roles",
};

async function RolesContent() {
  const ctx = await requireStaffPage();
  if (!can(ctx, "roles.manage")) {
    return (
      <ErrorState
        title="Access Restricted"
        message={`Your role (${ctx.role.name}) does not include the "roles.manage" permission.`}
      />
    );
  }

  const data = await listRolesWithPermissions();

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Admin", href: "/admin" },
          { label: "Roles" },
        ]}
      />
      <header className="space-y-1">
        <h1 className="text-h2 text-ink-900">Roles & Permissions</h1>
        <p className="text-sm text-ink-600">
          Inspect system role permission matrices and create or edit custom
          roles.
        </p>
      </header>

      <RolesManager
        roles={data.roles}
        permissionCatalogue={data.permissionCatalogue}
      />
    </div>
  );
}

export default function AdminRolesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <RolesContent />
    </Suspense>
  );
}

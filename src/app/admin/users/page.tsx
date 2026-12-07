import type { Metadata } from "next";
import { Suspense } from "react";
import { UsersManager } from "@/components/admin/modules/users-manager";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import { listStaffMembers } from "@/server/services/admin-rbac";

export const metadata: Metadata = {
  title: "Admin — Staff",
};

async function UsersContent() {
  const ctx = await requireStaffPage();
  if (!can(ctx, "staff.manage")) {
    return (
      <ErrorState
        title="Access Restricted"
        message={`Your role (${ctx.role.name}) does not include the "staff.manage" permission.`}
      />
    );
  }

  const data = await listStaffMembers();

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Admin", href: "/admin" },
          { label: "Staff" },
        ]}
      />
      <header className="space-y-1">
        <h1 className="text-h2 text-ink-900">Staff Members</h1>
        <p className="text-sm text-ink-600">
          Promote registered accounts to staff roles and manage active admin
          access.
        </p>
      </header>

      <UsersManager
        staff={data.staff}
        roles={data.roles}
        activeSuperAdminCount={data.activeSuperAdminCount}
        currentUserId={ctx.user.id}
      />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-80 w-full" />
        </div>
      }
    >
      <UsersContent />
    </Suspense>
  );
}

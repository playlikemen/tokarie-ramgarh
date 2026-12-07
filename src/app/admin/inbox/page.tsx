import type { Metadata } from "next";
import { Suspense } from "react";
import { InboxManager } from "@/components/admin/modules/inbox-manager";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import { getAdminInboxOverview } from "@/server/services/admin-inbox";

export const metadata: Metadata = {
  title: "Admin — Inbox & Subscribers",
};

async function AdminInboxInner() {
  const ctx = await requireStaffPage();
  if (!can(ctx, "content.write")) {
    return (
      <ErrorState
        title="Access Restricted"
        message={`Your role (${ctx.role.name}) does not include the "content.write" permission.`}
      />
    );
  }

  const overview = await getAdminInboxOverview(ctx);

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Admin", href: "/admin" },
          { label: "Inbox & Subscribers" },
        ]}
      />
      <header className="space-y-1">
        <h1 className="text-h2 text-ink-900">Inbox & Subscribers</h1>
        <p className="text-sm text-ink-600">
          Review customer contact inquiries, marketplace alerts, and manage
          storefront newsletter subscribers.
        </p>
      </header>

      <InboxManager overview={overview} />
    </div>
  );
}

export default function AdminInboxPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <AdminInboxInner />
    </Suspense>
  );
}

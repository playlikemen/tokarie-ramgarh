import type { Metadata } from "next";
import { Suspense } from "react";
import { BannersManager } from "@/components/admin/modules/banners-manager";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import { listAdminBanners } from "@/server/services/admin-content";

export const metadata: Metadata = {
  title: "Admin — Banners",
};

async function BannersContent() {
  const ctx = await requireStaffPage();
  if (!can(ctx, "content.write")) {
    return (
      <ErrorState
        title="Access Restricted"
        message={`Your role (${ctx.role.name}) does not include the "content.write" permission.`}
      />
    );
  }

  const banners = await listAdminBanners();

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Admin", href: "/admin" },
          { label: "Banners" },
        ]}
      />
      <header className="space-y-1">
        <h1 className="text-h2 text-ink-900">Banners</h1>
        <p className="text-sm text-ink-600">
          Create and schedule storefront banners across hero, promo strip,
          category top, and homepage mid placements.
        </p>
      </header>

      <BannersManager banners={banners} />
    </div>
  );
}

export default function AdminBannersPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <BannersContent />
    </Suspense>
  );
}

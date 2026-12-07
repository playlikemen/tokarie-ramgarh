import type { Metadata } from "next";
import { Suspense } from "react";
import { LocalitiesManager } from "@/components/admin/modules/localities-manager";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { can } from "@/server/rbac/can";
import {
  listAdminDeliveryZones,
  listAdminLocalities,
} from "@/server/services/admin-localities";

export const metadata: Metadata = {
  title: "Admin — Localities & Delivery Zones",
};

async function LocalitiesContent() {
  const ctx = await requireStaffPage();
  if (!can(ctx, "localities.write")) {
    return (
      <ErrorState
        title="Access Restricted"
        message={`Your role (${ctx.role.name}) does not include the "localities.write" permission.`}
      />
    );
  }

  const [localities, zones] = await Promise.all([
    listAdminLocalities(),
    listAdminDeliveryZones(),
  ]);

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Admin", href: "/admin" },
          { label: "Localities & Delivery Zones" },
        ]}
      />
      <header className="space-y-1">
        <h1 className="text-h2 text-ink-900">Localities & Delivery Zones</h1>
        <p className="text-sm text-ink-600">
          Maintain verified Ramgarh district hierarchy, PIN-code serviceability,
          COD availability, and ETA rules.
        </p>
      </header>

      <LocalitiesManager localities={localities} zones={zones} />
    </div>
  );
}

export default function AdminLocalitiesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-96 w-full" />
        </div>
      }
    >
      <LocalitiesContent />
    </Suspense>
  );
}

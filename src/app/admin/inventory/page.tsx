import type { Metadata } from "next";
import { Suspense } from "react";
import { InventoryManager } from "@/components/admin/inventory/inventory-manager";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { TableSkeleton } from "@/components/shared/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { assertCan, can } from "@/server/rbac/can";
import { listAdminInventory } from "@/server/services/admin-inventory";
import { parseAdminInventoryFilters } from "@/server/validators/admin-inventory";

export const metadata: Metadata = {
  title: "Inventory · Admin",
};

async function InventoryContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, rawSearchParams] = await Promise.all([
    requireStaffPage(),
    searchParamsPromise,
  ]);
  assertCan(ctx, "inventory.read");

  const filter = parseAdminInventoryFilters(rawSearchParams);
  const result = await listAdminInventory(ctx, filter);
  const canAdjust = can(ctx, "inventory.adjust");

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumbs
          items={[
            { label: "Admin", href: "/admin" },
            { label: "Inventory" },
          ]}
        />
        <h1 className="text-h2 mt-1 text-ink-900">Inventory</h1>
        <p className="text-sm text-ink-600">
          Monitor on-hand, reserved, and available stock across active variants
          and record auditable adjustments.
        </p>
      </div>

      <InventoryManager
        rows={result.rows}
        total={result.total}
        summary={result.summary}
        filter={filter}
        canAdjust={canAdjust}
      />
    </div>
  );
}

export default function AdminInventoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-14 w-64" />
          <Skeleton className="h-16 w-full" />
          <TableSkeleton rows={8} cols={6} />
        </div>
      }
    >
      <InventoryContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}

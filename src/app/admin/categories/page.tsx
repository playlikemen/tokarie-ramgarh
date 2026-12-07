import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoriesManager } from "@/components/admin/categories/categories-manager";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import { listAdminCategories } from "@/server/services/admin-catalog";

export const metadata: Metadata = {
  title: "Categories · Admin",
};

async function CategoriesContent() {
  const ctx = await requireStaffPage();
  assertCan(ctx, "categories.write");

  const tree = await listAdminCategories(ctx);

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumbs
          items={[
            { label: "Admin", href: "/admin" },
            { label: "Categories" },
          ]}
        />
        <h1 className="text-h2 mt-1 text-ink-900">Categories</h1>
      </div>

      <CategoriesManager tree={tree} />
    </div>
  );
}

export default function AdminCategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-14 w-64" />
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-20 w-full" />
            ))}
          </div>
        </div>
      }
    >
      <CategoriesContent />
    </Suspense>
  );
}

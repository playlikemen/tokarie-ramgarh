import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductForm } from "@/components/admin/products/product-form";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import { getAdminCatalogFormOptions } from "@/server/services/admin-catalog";

export const metadata: Metadata = {
  title: "New Product · Admin",
};

async function NewProductContent() {
  const ctx = await requireStaffPage();
  assertCan(ctx, "products.write");

  const options = await getAdminCatalogFormOptions(ctx);

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumbs
          items={[
            { label: "Admin", href: "/admin" },
            { label: "Products", href: "/admin/products" },
            { label: "New Product" },
          ]}
        />
        <h1 className="text-h2 mt-1 text-ink-900">New Product</h1>
        <p className="text-sm text-ink-600">
          Add a new product with variants, initial inventory, images, and SEO
          metadata.
        </p>
      </div>

      <ProductForm mode="create" options={options} />
    </div>
  );
}

export default function AdminNewProductPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-14 w-64" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <NewProductContent />
    </Suspense>
  );
}

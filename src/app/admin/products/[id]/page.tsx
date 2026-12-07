import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { ProductForm } from "@/components/admin/products/product-form";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { assertCan, can } from "@/server/rbac/can";
import {
  getAdminCatalogFormOptions,
  getAdminProductById,
} from "@/server/services/admin-catalog";

export const metadata: Metadata = {
  title: "Edit Product · Admin",
};

async function EditProductContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [ctx, { id }] = await Promise.all([
    requireStaffPage(),
    paramsPromise,
  ]);
  assertCan(ctx, "products.read");

  if (!z.string().uuid().safeParse(id).success) {
    notFound();
  }

  const [product, options] = await Promise.all([
    getAdminProductById(ctx, id),
    getAdminCatalogFormOptions(ctx),
  ]);

  if (!product) {
    notFound();
  }

  const canWrite = can(ctx, "products.write");
  const canDelete = can(ctx, "products.delete");

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumbs
          items={[
            { label: "Admin", href: "/admin" },
            { label: "Products", href: "/admin/products" },
            { label: product.name },
          ]}
        />
        <h1 className="text-h2 mt-1 text-ink-900">{product.name}</h1>
        <p className="text-sm text-ink-600">
          Update product copy, pricing, variants, images, and SEO metadata.
        </p>
      </div>

      <ProductForm
        mode="edit"
        product={product}
        options={options}
        readOnly={!canWrite}
        canDelete={canDelete}
      />
    </div>
  );
}

export default function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-14 w-72" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <EditProductContent paramsPromise={params} />
    </Suspense>
  );
}

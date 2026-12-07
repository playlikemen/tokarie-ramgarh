import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { ProductsTable } from "@/components/admin/products/products-table";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { TableSkeleton } from "@/components/shared/skeletons";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireStaffPage } from "@/server/auth/guards";
import { assertCan, can } from "@/server/rbac/can";
import {
  getAdminCatalogFormOptions,
  listAdminProducts,
} from "@/server/services/admin-catalog";
import { parseAdminProductFilters } from "@/server/validators/admin-catalog";

export const metadata: Metadata = {
  title: "Products · Admin",
};

async function ProductsListContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [ctx, rawSearchParams] = await Promise.all([
    requireStaffPage(),
    searchParamsPromise,
  ]);
  assertCan(ctx, "products.read");

  const filter = parseAdminProductFilters(rawSearchParams);
  const [result, options] = await Promise.all([
    listAdminProducts(ctx, filter),
    getAdminCatalogFormOptions(ctx),
  ]);

  const canWrite = can(ctx, "products.write");
  const canDelete = can(ctx, "products.delete");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Breadcrumbs
            items={[
              { label: "Admin", href: "/admin" },
              { label: "Products" },
            ]}
          />
          <h1 className="text-h2 mt-1 text-ink-900">Products</h1>
          <p className="text-sm text-ink-600">
            Manage product listings, variants, pricing, and storefront
            visibility.
          </p>
        </div>

        {canWrite ? (
          <Button asChild variant="primary">
            <Link href="/admin/products/new">
              <Plus className="size-4" aria-hidden="true" />
              <span>Add Product</span>
            </Link>
          </Button>
        ) : null}
      </div>

      <ProductsTable
        rows={result.rows}
        total={result.total}
        filter={filter}
        options={options}
        canWrite={canWrite}
        canDelete={canDelete}
      />
    </div>
  );
}

export default function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-14 w-64" />
          <Skeleton className="h-28 w-full" />
          <TableSkeleton rows={8} cols={6} />
        </div>
      }
    >
      <ProductsListContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}

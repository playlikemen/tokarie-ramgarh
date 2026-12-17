import { PackageSearch } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import {
  ActiveFilterChips,
  FilterDrawer,
  FilterSidebar,
  SortSelect,
} from "@/components/store/catalog-filters";
import { ProductCard } from "@/components/store/product-card";
import {
  buildCatalogHref,
  type CatalogFilters,
} from "@/lib/catalog-filters";
import type { ProductListingResult } from "@/server/services/catalog";

interface CatalogListingViewProps {
  basePath: string;
  filters: CatalogFilters;
  result: ProductListingResult;
  lockedCategorySlug?: string;
}

export function CatalogListingView({
  basePath,
  filters,
  result,
  lockedCategorySlug,
}: CatalogListingViewProps) {
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
      <FilterSidebar
        basePath={basePath}
        filters={filters}
        categories={result.facets.categories}
        sellers={result.facets.sellers}
        localities={result.facets.localities}
        lockedCategorySlug={lockedCategorySlug}
      />

      <div className="min-w-0 flex-1 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 px-4 py-3">
          <div className="flex items-center gap-3">
            <FilterDrawer
              basePath={basePath}
              filters={filters}
              categories={result.facets.categories}
              sellers={result.facets.sellers}
              localities={result.facets.localities}
              lockedCategorySlug={lockedCategorySlug}
            />
            <p className="text-sm text-ink-600 tabular-nums">
              Showing{" "}
              <strong className="font-semibold text-ink-900">
                {result.items.length}
              </strong>{" "}
              of{" "}
              <strong className="font-semibold text-ink-900">
                {result.total}
              </strong>{" "}
              {result.total === 1 ? "product" : "products"}
            </p>
          </div>

          <SortSelect
            basePath={basePath}
            filters={filters}
            hasQuery={Boolean(filters.q)}
          />
        </div>

        <ActiveFilterChips
          basePath={basePath}
          filters={filters}
          lockedCategorySlug={lockedCategorySlug}
        />

        {result.items.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title="No matching products found"
            description="Try removing some filters or exploring our full catalog of Ramgarh products."
            actionLabel="Reset all filters"
            actionHref={basePath}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:gap-6">
              {result.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <Pagination
              currentPage={result.page}
              totalPages={result.totalPages}
              buildHref={(page) =>
                buildCatalogHref(basePath, { ...filters, page })
              }
              className="pt-4"
            />
          </>
        )}
      </div>
    </div>
  );
}

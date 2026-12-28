import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ProductGridSkeleton } from "@/components/shared/skeletons";
import { CatalogListingView } from "@/components/store/catalog-listing-view";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseCatalogFilters } from "@/lib/catalog-filters";
import { env } from "@/env";
import { buildSocialMetadata } from "@/lib/seo";
import { getCategoriesWithCounts } from "@/server/services/catalog";
import { searchCatalog } from "@/server/services/search";

const pageTitle = "Search";
const pageDescription =
  "Search local products, categories, and sellers on Ramgarh की Tokrie.";
const canonicalUrl = `${env.NEXT_PUBLIC_APP_URL}/search`;

export const metadata: Metadata = {
  title: pageTitle,
  description: pageDescription,
  alternates: {
    canonical: canonicalUrl,
  },
  ...buildSocialMetadata({
    title: pageTitle,
    description: pageDescription,
    url: canonicalUrl,
  }),
};

async function SearchContent({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [raw, categories] = await Promise.all([
    searchParamsPromise,
    getCategoriesWithCounts(),
  ]);
  const filters = parseCatalogFilters(raw);
  const query = filters.q ?? "";

  if (!query) {
    return (
      <div className="space-y-8">
        <div className="rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 sm:p-8">
          <h2 className="font-display text-2xl text-ink-900">
            What are you looking for?
          </h2>
          <p className="mt-1.5 text-sm text-ink-600">
            Search by product name, ingredient, craft, category, or seller.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="inline-flex min-h-10 items-center rounded-full border border-beige-300 bg-cream-100 px-4 text-sm font-medium text-ink-900 hover:border-forest-700 hover:bg-beige-200"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const result = await searchCatalog(filters);

  return (
    <div className="space-y-6">
      {result.didYouMean ? (
        <div className="rounded-[var(--radius-md)] border border-beige-300 bg-terracotta-100/60 px-4 py-3 text-sm text-ink-900">
          Did you mean{" "}
          <Link
            href={`/search?q=${encodeURIComponent(result.didYouMean)}`}
            className="font-semibold text-forest-800 underline underline-offset-4"
          >
            {result.didYouMean}
          </Link>
          ?
        </div>
      ) : null}

      <CatalogListingView
        basePath="/search"
        filters={filters}
        result={result}
      />

      {result.total === 0 ? (
        <div className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5">
          <p className="text-sm font-semibold text-ink-900">
            Explore popular categories instead
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="inline-flex min-h-9 items-center rounded-full border border-beige-300 bg-cream-100 px-3.5 text-xs font-medium text-ink-900 hover:border-forest-700"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-4">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Search" }]}
        />
        <h1 className="text-h1 text-ink-900">Search Ramgarh की Tokrie</h1>

        <form action="/search" method="get" className="flex max-w-xl gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-500"
              aria-hidden="true"
            />
            <Input
              name="q"
              type="search"
              placeholder="Search pickles, bamboo baskets, honey, sellers..."
              aria-label="Search query"
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="primary">
            Search
          </Button>
        </form>
      </div>

      <Suspense fallback={<ProductGridSkeleton count={8} />}>
        <SearchContent searchParamsPromise={searchParams} />
      </Suspense>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ProductGridSkeleton } from "@/components/shared/skeletons";
import { BannerCarousel } from "@/components/store/banner-carousel";
import { CatalogListingView } from "@/components/store/catalog-listing-view";
import { env } from "@/env";
import { buildCatalogHref, parseCatalogFilters } from "@/lib/catalog-filters";
import { buildSocialMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { getActiveBanners } from "@/server/services/banners";
import {
  getCategoriesWithCounts,
  getCategoryBySlug,
  listProducts,
  type CategorySummary,
} from "@/server/services/catalog";
import { getBannerSettings } from "@/server/services/settings";

// Blocks on the slug lookup so unknown slugs get a real 404 status, not a streamed soft 404.
export const instant = false;

export async function generateStaticParams() {
  try {
    const roots = await getCategoriesWithCounts();
    const slugs = roots.flatMap((root) => [
      root.slug,
      ...root.children.map((child) => child.slug),
    ]);
    return [...new Set(slugs)].map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) {
    return { title: "Category Not Found" };
  }
  const title = category.name;
  const description =
    category.description ??
    `Browse ${category.name} products on Ramgarh की Tokrie.`;
  const canonicalUrl = `${env.NEXT_PUBLIC_APP_URL}/categories/${category.slug}`;
  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    ...buildSocialMetadata({
      title,
      description,
      url: canonicalUrl,
      images: category.imageUrl
        ? [{ url: category.imageUrl, alt: category.name }]
        : undefined,
    }),
  };
}

async function CategoryContent({
  category,
  searchParamsPromise,
}: {
  category: CategorySummary;
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const slug = category.slug;
  const [rawSearch, categoryTopBanners, bannerSettings] = await Promise.all([
    searchParamsPromise,
    getActiveBanners("category_top"),
    getBannerSettings(),
  ]);

  const parsed = parseCatalogFilters(rawSearch);
  const filters = {
    ...parsed,
    category: slug,
  };
  const subCategory = filters.sub
    ? category.children.find((child) => child.slug === filters.sub)
    : undefined;
  const categoryIds = !filters.sub
    ? [category.id, ...category.children.map((child) => child.id)]
    : subCategory
      ? [subCategory.id]
      : undefined;
  const result = await listProducts(filters, { categoryIds });
  const basePath = `/categories/${slug}`;
  const baseUrl = env.NEXT_PUBLIC_APP_URL;
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
      { "@type": "ListItem", position: 2, name: "Categories", item: `${baseUrl}/categories` },
      { "@type": "ListItem", position: 3, name: category.name, item: `${baseUrl}${basePath}` },
    ],
  };

  return (
    <div className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema).replace(/</g, "\\u003c") }}
      />
      <div className="space-y-3">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Categories", href: "/categories" },
            { label: category.name },
          ]}
        />
        <div>
          <h1 className="text-h1 text-ink-900">{category.name}</h1>
          {category.description ? (
            <p className="mt-1.5 max-w-2xl text-sm text-ink-600 sm:text-base">
              {category.description}
            </p>
          ) : null}
        </div>

        {category.children.length > 0 ? (
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href={buildCatalogHref(basePath, {
                ...filters,
                sub: undefined,
                page: 1,
              })}
              className={cn(
                "inline-flex min-h-9 items-center rounded-full border px-3.5 py-1 text-xs font-medium transition-colors",
                !filters.sub
                  ? "border-forest-700 bg-forest-700 text-cream-50"
                  : "border-beige-300 bg-cream-50 text-ink-900 hover:bg-beige-200",
              )}
            >
              All in {category.name}
            </Link>
            {category.children.map((sub) => {
              const active = filters.sub === sub.slug;
              return (
                <Link
                  key={sub.id}
                  href={buildCatalogHref(basePath, {
                    ...filters,
                    sub: sub.slug,
                    page: 1,
                  })}
                  className={cn(
                    "inline-flex min-h-9 items-center gap-1 rounded-full border px-3.5 py-1 text-xs font-medium transition-colors",
                    active
                      ? "border-forest-700 bg-forest-700 text-cream-50"
                      : "border-beige-300 bg-cream-50 text-ink-900 hover:bg-beige-200",
                  )}
                >
                  <span>{sub.name}</span>
                  <span className="tabular-nums opacity-80">
                    ({sub.productCount})
                  </span>
                </Link>
              );
            })}
          </div>
        ) : null}
      </div>

      {bannerSettings.categoryTopEnabled && categoryTopBanners.length > 0 ? (
        <BannerCarousel
          slides={categoryTopBanners}
          settings={bannerSettings}
          variant="category"
          ariaLabel="Category promotional flyers"
        />
      ) : null}

      <CatalogListingView
        basePath={basePath}
        filters={filters}
        result={result}
        lockedCategorySlug={slug}
      />
    </div>
  );
}

export default async function CategorySlugPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Resolve before any Suspense boundary so missing slugs return a real 404.
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<ProductGridSkeleton count={8} />}>
        <CategoryContent
          category={category}
          searchParamsPromise={searchParams}
        />
      </Suspense>
    </div>
  );
}

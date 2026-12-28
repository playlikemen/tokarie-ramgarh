import type { Metadata } from "next";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { ProductGridSkeleton } from "@/components/shared/skeletons";
import { BannerCarousel } from "@/components/store/banner-carousel";
import { CatalogListingView } from "@/components/store/catalog-listing-view";
import { env } from "@/env";
import { parseCatalogFilters } from "@/lib/catalog-filters";
import { buildSocialMetadata } from "@/lib/seo";
import { getActiveBanners } from "@/server/services/banners";
import { listProducts } from "@/server/services/catalog";
import { getBannerSettings } from "@/server/services/settings";

const pageTitle = "Shop All Products";
const pageDescription =
  "Browse locally made foods, spices, handloom textiles, handicrafts, and forest goods on Ramgarh की Tokrie.";
const canonicalUrl = `${env.NEXT_PUBLIC_APP_URL}/shop`;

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

async function ShopResults({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [raw, categoryTopBanners, bannerSettings] = await Promise.all([
    searchParamsPromise,
    getActiveBanners("category_top"),
    getBannerSettings(),
  ]);
  const filters = parseCatalogFilters(raw);
  const result = await listProducts(filters);

  return (
    <div className="space-y-6">
      {bannerSettings.categoryTopEnabled && categoryTopBanners.length > 0 ? (
        <BannerCarousel
          slides={categoryTopBanners}
          settings={bannerSettings}
          variant="category"
          ariaLabel="Featured shop promotions"
        />
      ) : null}
      <CatalogListingView
        basePath="/shop"
        filters={filters}
        result={result}
      />
    </div>
  );
}

export default function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto max-w-[1280px] space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="space-y-3">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Shop" }]}
        />
        <div>
          <h1 className="text-h1 text-ink-900">Shop All Products</h1>
          <p className="mt-1.5 text-sm text-ink-600 sm:text-base">
            Filter by category, availability, price, seller, and locality across
            our active catalog.
          </p>
        </div>
      </div>

      <Suspense fallback={<ProductGridSkeleton count={8} />}>
        <ShopResults searchParamsPromise={searchParams} />
      </Suspense>
    </div>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { env } from "@/env";
import { resolveSafeHref } from "@/lib/safe-href";
import { buildSocialMetadata } from "@/lib/seo";
import {
  ArrowRight,
  BadgeCheck,
  HandCoins,
  Headphones,
  LayoutGrid,
  MapPin,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import { SectionHeader } from "@/components/shared/section-header";
import { BannerCarousel } from "@/components/store/banner-carousel";
import { CategoryTile } from "@/components/store/category-tile";
import { MadeInRamgarhBand } from "@/components/store/made-in-ramgarh-band";
import { NewsletterForm } from "@/components/store/newsletter-form";
import { ProductCard } from "@/components/store/product-card";
import { SellerCard } from "@/components/store/seller-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getActiveBannersByPlacement } from "@/server/services/banners";
import {
  getCategoriesWithCounts,
  hydrateCuratedProductCards,
  listHomepageProductShelves,
  type ProductCardItem,
} from "@/server/services/catalog";
import { getActiveCollections } from "@/server/services/collections";
import {
  listFeaturedSellers,
  listLocalitiesWithProducts,
  listSellersByIds,
  type PublicSellerCard,
} from "@/server/services/sellers";
import {
  getBannerSettings,
  getHomepageSettings,
} from "@/server/services/settings";
import { listActiveTestimonials } from "@/server/services/testimonials";
import {
  bannerSettingsValueSchema,
  homepageSettingsValueSchema,
} from "@/server/validators/settings";

const EMPTY_BANNERS = {
  hero: [],
  promo_strip: [],
  category_top: [],
  homepage_mid: [],
} as const;

const EMPTY_SHELVES = {
  featured: [],
  bestsellers: [],
  newest: [],
  verifiedSellerProducts: [],
} as const;

const WHY_TOKRE_POINTS = [
  {
    icon: Store,
    title: "Local Makers First",
    body: "Every listing belongs to a named producer, kitchen, artisan, or collective.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Seller Directory",
    body: "Admin checks seller details before marking businesses as verified.",
  },
  {
    icon: HandCoins,
    title: "Transparent Pricing & COD",
    body: "Pay Cash on Delivery where eligible or online when payment gateway is active.",
  },
  {
    icon: Headphones,
    title: "Real Order Tracking",
    body: "Follow every stage from placement to delivery using live backend history.",
  },
] as const;

const TRUST_STRIP = [
  { icon: MapPin, label: "6 Ramgarh Blocks" },
  { icon: ShieldCheck, label: "Verified Makers" },
  { icon: HandCoins, label: "COD Available" },
  { icon: Truck, label: "Free Delivery ₹499+" },
] as const;

const showDemoBadges = process.env.NEXT_PUBLIC_SHOW_DEMO_BADGES !== "false";

export const metadata: Metadata = {
  alternates: {
    canonical: `${env.NEXT_PUBLIC_APP_URL}/`,
  },
  ...buildSocialMetadata({
    title: "Ramgarh की Tokrie · Ramgarh ka apna local bazaar",
    description:
      "Discover products made, grown, and crafted by local businesses, artisans, and farmers in Ramgarh district, Jharkhand.",
    url: `${env.NEXT_PUBLIC_APP_URL}/`,
  }),
};

export default async function HomePage() {
  const [
    homepage,
    bannerSettings,
    banners,
    categories,
    shelves,
    featuredSellers,
    localities,
    collections,
    testimonials,
  ] = await Promise.all([
    getHomepageSettings().catch(() =>
      homepageSettingsValueSchema.parse({ hero: {} }),
    ),
    getBannerSettings().catch(() => bannerSettingsValueSchema.parse({})),
    getActiveBannersByPlacement().catch(() => ({
      hero: [...EMPTY_BANNERS.hero],
      promo_strip: [...EMPTY_BANNERS.promo_strip],
      category_top: [...EMPTY_BANNERS.category_top],
      homepage_mid: [...EMPTY_BANNERS.homepage_mid],
    })),
    getCategoriesWithCounts().catch(() => []),
    listHomepageProductShelves(8, 4).catch(() => ({
      featured: [...EMPTY_SHELVES.featured],
      bestsellers: [...EMPTY_SHELVES.bestsellers],
      newest: [...EMPTY_SHELVES.newest],
      verifiedSellerProducts: [...EMPTY_SHELVES.verifiedSellerProducts],
    })),
    listFeaturedSellers(4).catch(() => []),
    listLocalitiesWithProducts().catch(() => []),
    getActiveCollections().catch(() => []),
    listActiveTestimonials().catch(() => []),
  ]);

  const { featured, bestsellers, newest, verifiedSellerProducts } = shelves;

  const { hero, sections } = homepage;

  // Hydrate any admin-curated product/seller overrides configured in /admin/content
  const curatedProductSections = new Map<string, ProductCardItem[]>();
  const curatedSellerSectionIds: string[] = [];
  const curatedProductSectionIds = new Map<string, string[]>();

  for (const sec of sections) {
    if (
      sec.enabled &&
      sec.productIds &&
      sec.productIds.length > 0 &&
      (sec.key === "featured" ||
        sec.key === "bestsellers" ||
        sec.key === "recent")
    ) {
      curatedProductSectionIds.set(sec.key, sec.productIds);
    }
    if (
      sec.enabled &&
      sec.key === "sellers_spotlight" &&
      sec.sellerIds &&
      sec.sellerIds.length > 0
    ) {
      curatedSellerSectionIds.push(...sec.sellerIds);
    }
  }

  if (curatedProductSectionIds.size > 0) {
    try {
      const curatedCards = await hydrateCuratedProductCards([
        ...new Set([...curatedProductSectionIds.values()].flat()),
      ]);
      const cardsById = new Map(curatedCards.map((card) => [card.id, card]));
      for (const [key, ids] of curatedProductSectionIds) {
        const items = ids
          .map((id) => cardsById.get(id))
          .filter((item): item is ProductCardItem => Boolean(item));
        if (items.length > 0) {
          curatedProductSections.set(key, items);
        }
      }
    } catch {
      // Fall back to the default shelves if curated hydration fails.
    }
  }

  let resolvedSellers: PublicSellerCard[] = featuredSellers;
  if (curatedSellerSectionIds.length > 0) {
    try {
      resolvedSellers = await listSellersByIds(curatedSellerSectionIds);
    } catch {
      resolvedSellers = featuredSellers;
    }
  }

  const showHeroCarousel =
    bannerSettings.heroEnabled && banners.hero.length > 0;
  const showPromoCarousel =
    bannerSettings.promoStripEnabled && banners.promo_strip.length > 0;
  const showMidCarousel =
    bannerSettings.homepageMidEnabled && banners.homepage_mid.length > 0;

  const enabledSections = sections.filter((s) => s.enabled);
  const midBannerAfterIdx = enabledSections.findIndex(
    (s, idx) => s.key === "bestsellers" || idx >= 2,
  );
  const midBannerEl = showMidCarousel ? (
    <section
      key="homepage-mid-flyers"
      aria-label="Mid-page promotional flyers"
      className="mx-auto max-w-[1280px] px-3 py-4 sm:px-6 sm:py-6 lg:px-8"
    >
      <BannerCarousel
        slides={banners.homepage_mid}
        settings={bannerSettings}
        variant="mid"
        ariaLabel="Featured campaign banners"
      />
    </section>
  ) : null;

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: env.NEXT_PUBLIC_APP_NAME,
    url: env.NEXT_PUBLIC_APP_URL,
    description:
      "Marketplace for products made, grown, and crafted by local businesses, artisans, and communities in Ramgarh district, Jharkhand.",
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(orgSchema).replace(/</g, "\\u003c"),
        }}
      />

      {/* Mobile Flipkart-style Top Category Rail + Hero Flyer Carousel */}
      <section className="border-b border-beige-300 bg-cream-100 pt-3 pb-5 sm:pt-6 sm:pb-10 lg:py-10">
        <div className="mx-auto max-w-[1280px] space-y-4 px-3 sm:space-y-6 sm:px-6 lg:px-8">
          {/* Mobile Native App Horizontal Category Icon Strip */}
          {categories.length > 0 ? (
            <nav
              aria-label="Quick categories"
              className="-mx-3 flex items-start gap-2.5 overflow-x-auto px-3 pb-1 no-scrollbar md:hidden"
            >
              <Link
                href="/categories"
                className="flex w-16 shrink-0 flex-col items-center gap-1 text-center"
              >
                <span className="flex size-13 items-center justify-center rounded-2xl border border-terracotta-600/30 bg-terracotta-100/75 text-terracotta-700 shadow-2xs">
                  <LayoutGrid className="size-5" aria-hidden="true" />
                </span>
                <span className="line-clamp-1 text-[11px] font-semibold text-ink-900">
                  All
                </span>
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.slug}`}
                  className="flex w-16 shrink-0 flex-col items-center gap-1 text-center"
                >
                  <span className="relative size-13 overflow-hidden rounded-2xl border border-beige-300 bg-cream-50 shadow-2xs">
                    <Image
                      src={
                        cat.imageUrl ?? "/images/placeholders/basket-weave.svg"
                      }
                      alt={cat.name}
                      fill
                      sizes="52px"
                      className="object-cover"
                    />
                  </span>
                  <span className="line-clamp-1 w-full text-[11px] font-medium text-ink-900">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </nav>
          ) : null}

          {/* Desktop Quick Search + Category Filter Pills */}
          <div className="hidden flex-col gap-3 lg:flex lg:flex-row lg:items-center lg:justify-between">
            <form
              action="/shop"
              method="get"
              role="search"
              aria-label="Quick search marketplace products"
              className="flex w-full max-w-md items-center gap-2 rounded-full border border-beige-300 bg-cream-50 px-4 py-2 shadow-xs focus-within:border-terracotta-600 focus-within:ring-2 focus-within:ring-terracotta-600/15"
            >
              <svg
                className="size-4 shrink-0 text-ink-500"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="search"
                name="q"
                placeholder="Search honey, bamboo craft, staples..."
                aria-label="Search products"
                className="min-w-0 flex-1 bg-transparent text-sm text-ink-900 placeholder:text-ink-500 focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded-full bg-terracotta-600 px-3.5 py-1 text-xs font-semibold text-cream-50 transition-colors hover:bg-terracotta-700"
              >
                Find
              </button>
            </form>

            {categories.length > 0 ? (
              <nav
                aria-label="Quick category links"
                className="flex min-w-0 max-w-full items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
              >
                <Link
                  href="/shop"
                  className="shrink-0 rounded-full bg-terracotta-600 px-4 py-1.5 text-xs font-semibold text-cream-50 shadow-xs transition-colors hover:bg-terracotta-700"
                >
                  All Products
                </Link>
                {categories.slice(0, 8).map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.slug}`}
                    className="shrink-0 rounded-full border border-beige-300 bg-cream-50 px-3.5 py-1.5 text-xs font-medium text-ink-800 transition-colors hover:border-terracotta-600/40 hover:bg-terracotta-50 hover:text-terracotta-700"
                  >
                    {cat.name}
                  </Link>
                ))}
              </nav>
            ) : null}
          </div>

          {/* Admin-Managed Hero Flyer Carousel (falls back to Content Hero when empty/disabled) */}
          {showHeroCarousel ? (
            <BannerCarousel
              slides={banners.hero}
              settings={bannerSettings}
              variant="hero"
              ariaLabel="Featured marketplace hero banners"
              eyebrow={hero.eyebrow}
              secondaryCta={
                hero.secondaryCtaLabel
                  ? {
                      label: hero.secondaryCtaLabel,
                      href: hero.secondaryCtaHref,
                    }
                  : null
              }
            />
          ) : (
            <div className="grid items-center gap-6 rounded-[20px] border border-beige-300/80 bg-gradient-to-br from-cream-50 via-cream-100 to-terracotta-100/45 p-5 shadow-[var(--shadow-card)] sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
              <div className="space-y-4 lg:col-span-6">
                <span className="inline-flex items-center rounded-full border border-terracotta-600/25 bg-terracotta-100/75 px-3 py-1 text-[11px] font-bold tracking-[0.08em] text-terracotta-700 uppercase">
                  {hero.eyebrow}
                </span>
                <h1 className="text-display text-ink-900">{hero.title}</h1>
                <p className="max-w-xl text-base text-ink-700 sm:text-lg">
                  {hero.subtitle}
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Button
                    asChild
                    variant="accent"
                    size="lg"
                    className="rounded-full bg-terracotta-600 px-7 text-cream-50 hover:bg-terracotta-700"
                  >
                    <Link href={resolveSafeHref(hero.primaryCtaHref, "/shop")}>
                      <span>{hero.primaryCtaLabel}</span>
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="rounded-full bg-cream-50 px-6"
                  >
                    <Link
                      href={resolveSafeHref(hero.secondaryCtaHref, "/sellers")}
                    >
                      {hero.secondaryCtaLabel}
                    </Link>
                  </Button>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative aspect-[15/9] w-full overflow-hidden rounded-[20px] border border-beige-300 bg-beige-200 shadow-[var(--shadow-card)]">
                  <Image
                    src={hero.imageUrl || "/images/products/hero-bazaar.jpg"}
                    alt="Ramgarh की Tokrie local spice and craft marketplace"
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Compact Trust Strip */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            {TRUST_STRIP.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="inline-flex items-center gap-2 rounded-xl border border-beige-300 bg-cream-50 px-3 py-2 text-xs font-semibold text-ink-800 shadow-2xs sm:justify-center"
                >
                  <Icon
                    className="size-3.5 shrink-0 text-forest-700"
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Admin-Managed Promo Flyer Strip */}
      {showPromoCarousel ? (
        <section
          aria-label="Promotional offers"
          className="mx-auto max-w-[1280px] px-3 pt-5 sm:px-6 sm:pt-8 lg:px-8"
        >
          <BannerCarousel
            slides={banners.promo_strip}
            settings={bannerSettings}
            variant="promo"
            ariaLabel="Promotional deal slides"
          />
        </section>
      ) : null}

      {/* Settings-driven ordered sections */}
      {enabledSections.map((section, idx) => {
        const maybeMidBanner =
          showMidCarousel && idx === midBannerAfterIdx ? midBannerEl : null;

        switch (section.key) {
          case "categories": {
            const sectionCategories =
              section.categoryIds && section.categoryIds.length > 0
                ? section.categoryIds
                    .map((id) => categories.find((c) => c.id === id))
                    .filter((c): c is (typeof categories)[number] => Boolean(c))
                : categories;
            const visibleCategories =
              sectionCategories.length > 0 ? sectionCategories : categories;
            if (visibleCategories.length === 0) return maybeMidBanner;

            return (
              <div key={section.key}>
                <section
                  id="categories"
                  className="mx-auto hidden max-w-[1280px] px-4 py-10 md:block sm:px-6 lg:px-8 lg:py-14"
                >
                  <SectionHeader
                    eyebrow="Categories"
                    title={section.title}
                    subtitle={section.subtitle}
                    href="/categories"
                    linkLabel="View all"
                  />
                  <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:gap-5">
                    {visibleCategories.map((cat) => (
                      <CategoryTile
                        key={cat.id}
                        category={cat}
                        variant="circle"
                      />
                    ))}
                  </div>
                </section>
                {maybeMidBanner}
              </div>
            );
          }

          case "featured": {
            const items = curatedProductSections.get("featured") ?? featured;
            if (items.length === 0) return maybeMidBanner;
            return (
              <div key={section.key}>
                <section
                  id="featured"
                  className="border-t border-beige-300/70 bg-cream-50/70 py-7 sm:py-12 lg:py-16"
                >
                  <div className="mx-auto max-w-[1280px] px-3 sm:px-6 lg:px-8">
                    <SectionHeader
                      eyebrow="Curated Picks"
                      title={section.title}
                      subtitle={section.subtitle}
                      href="/shop"
                      linkLabel="Shop all"
                    />
                    <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-8 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
                      {items.map((product) => (
                        <ProductCard key={product.id} product={product} />
                      ))}
                    </div>
                  </div>
                </section>
                {maybeMidBanner}
              </div>
            );
          }

          case "bestsellers": {
            const items =
              curatedProductSections.get("bestsellers") ?? bestsellers;
            if (items.length === 0) return maybeMidBanner;
            return (
              <div key={section.key}>
                <section
                  id="bestsellers"
                  className="mx-auto max-w-[1280px] px-3 py-7 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
                >
                  <SectionHeader
                    eyebrow="Favourites"
                    title={section.title}
                    subtitle={section.subtitle}
                    href="/shop?sort=popular"
                    linkLabel="View popular"
                  />
                  {/* Flipkart-style horizontal deal shelf on mobile, 4-col grid on desktop */}
                  <div className="-mx-3 mt-5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3 pb-2 no-scrollbar sm:mt-8 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4 lg:gap-6">
                    {items.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        className="w-[46vw] min-w-[164px] max-w-[205px] shrink-0 snap-start md:w-auto md:max-w-none"
                      />
                    ))}
                  </div>
                </section>
                {maybeMidBanner}
              </div>
            );
          }

          case "recent": {
            const items = curatedProductSections.get("recent") ?? newest;
            if (items.length === 0) return maybeMidBanner;
            return (
              <div key={section.key}>
                <section
                  id="recent"
                  className="border-t border-beige-300/70 bg-cream-50/70 py-7 sm:py-12 lg:py-16"
                >
                  <div className="mx-auto max-w-[1280px] px-3 sm:px-6 lg:px-8">
                    <SectionHeader
                      eyebrow="Fresh Listings"
                      title={section.title}
                      subtitle={section.subtitle}
                      href="/shop?sort=newest"
                      linkLabel="View newest"
                    />
                    <div className="-mx-3 mt-5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3 pb-2 no-scrollbar sm:mt-8 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4 lg:gap-6">
                      {items.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          className="w-[46vw] min-w-[164px] max-w-[205px] shrink-0 snap-start md:w-auto md:max-w-none"
                        />
                      ))}
                    </div>
                  </div>
                </section>
                {maybeMidBanner}
              </div>
            );
          }

          case "made_in_ramgarh": {
            return (
              <div key={section.key}>
                <MadeInRamgarhBand
                  title={section.title}
                  subtitle={section.subtitle}
                  localities={localities}
                />
                {maybeMidBanner}
              </div>
            );
          }

          case "sellers_spotlight": {
            if (resolvedSellers.length === 0) return maybeMidBanner;
            const spotlightSeller = resolvedSellers[0] ?? null;
            return (
              <div key={section.key}>
                <section
                  id="sellers-spotlight"
                  className="mx-auto max-w-[1280px] space-y-8 px-3 py-8 sm:space-y-10 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
                >
                  <SectionHeader
                    eyebrow="Local Businesses"
                    title={section.title}
                    subtitle={section.subtitle}
                    href="/sellers"
                    linkLabel="All sellers"
                  />

                  {spotlightSeller ? (
                    <div className="grid items-center gap-6 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)] lg:grid-cols-12 lg:p-8">
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-md)] border border-beige-300 bg-beige-200 lg:col-span-5">
                        <Image
                          src={
                            spotlightSeller.profileImageUrl ??
                            "/images/placeholders/basket-weave.svg"
                          }
                          alt={spotlightSeller.businessName}
                          fill
                          sizes="(max-width: 1024px) 100vw, 40vw"
                          className="object-cover"
                        />
                      </div>
                      <div className="space-y-3 lg:col-span-7">
                        <div className="flex flex-wrap items-center gap-2">
                          {spotlightSeller.verification === "verified" ? (
                            <Badge variant="verified">
                              <BadgeCheck
                                className="size-3"
                                aria-hidden="true"
                              />
                              Verified Seller
                            </Badge>
                          ) : null}
                          {spotlightSeller.isDemo && showDemoBadges ? (
                            <Badge variant="demo">Demo</Badge>
                          ) : null}
                        </div>
                        <h3 className="text-h2 text-ink-900">
                          {spotlightSeller.businessName}
                        </h3>
                        <p className="text-base text-ink-600">
                          {spotlightSeller.story ?? spotlightSeller.description}
                        </p>
                        <p className="text-sm font-medium text-forest-700 tabular-nums">
                          {spotlightSeller.productCount} active listings
                        </p>
                      </div>
                    </div>
                  ) : null}

                  <div
                    className={
                      resolvedSellers.length === 3
                        ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                        : resolvedSellers.length === 2
                          ? "grid gap-4 sm:grid-cols-2"
                          : "grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                    }
                  >
                    {resolvedSellers.map((seller) => (
                      <SellerCard key={seller.id} seller={seller} />
                    ))}
                  </div>

                  {verifiedSellerProducts.length > 0 ? (
                    <div className="space-y-4 pt-2">
                      <h3 className="text-h3 text-ink-900">
                        From Verified Local Sellers
                      </h3>
                      <div className="-mx-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3 pb-2 no-scrollbar md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:gap-6">
                        {verifiedSellerProducts.map((product) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            className="w-[46vw] min-w-[164px] max-w-[205px] shrink-0 snap-start md:w-auto md:max-w-none"
                          />
                        ))}
                      </div>
                    </div>
                  ) : null}
                </section>
                {maybeMidBanner}
              </div>
            );
          }

          case "collections": {
            const activeCollections = collections.filter(
              (c) => c.products.length > 0,
            );
            if (activeCollections.length === 0) return maybeMidBanner;
            return (
              <div key={section.key}>
                {activeCollections.map((activeCol) => (
                  <section
                    key={activeCol.id}
                    id={`collection-${activeCol.slug}`}
                    className="border-t border-beige-300 bg-beige-200/50 py-8 sm:py-12 lg:py-16"
                  >
                    <div className="mx-auto max-w-[1280px] space-y-6 px-3 sm:space-y-8 sm:px-6 lg:px-8">
                      <SectionHeader
                        eyebrow="Seasonal Edit"
                        title={activeCol.title}
                        subtitle={activeCol.description ?? section.subtitle}
                      />
                      <div className="-mx-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-3 pb-2 no-scrollbar md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:gap-6">
                        {activeCol.products.slice(0, 8).map((product) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            className="w-[46vw] min-w-[164px] max-w-[205px] shrink-0 snap-start md:w-auto md:max-w-none"
                          />
                        ))}
                      </div>
                    </div>
                  </section>
                ))}
                {maybeMidBanner}
              </div>
            );
          }

          case "why_tokrie": {
            return (
              <div key={section.key}>
                <section
                  id="why-tokrie"
                  className="mx-auto max-w-[1280px] px-3 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16"
                >
                  <SectionHeader
                    eyebrow="Why Ramgarh की Tokrie"
                    title={section.title}
                    subtitle={section.subtitle}
                  />
                  <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4 lg:grid-cols-4">
                    {WHY_TOKRE_POINTS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div
                          key={item.title}
                          className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4 shadow-[var(--shadow-card)] sm:p-5"
                        >
                          <div className="mb-3 flex size-9 items-center justify-center rounded-[var(--radius-sm)] bg-forest-100 text-forest-700 sm:size-10">
                            <Icon className="size-5" aria-hidden="true" />
                          </div>
                          <h3 className="font-display text-base text-ink-900 sm:text-lg">
                            {item.title}
                          </h3>
                          <p className="mt-1 text-xs text-ink-600 sm:mt-1.5 sm:text-sm">
                            {item.body}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </section>
                {maybeMidBanner}
              </div>
            );
          }

          case "testimonials": {
            if (testimonials.length === 0) return maybeMidBanner;
            return (
              <div key={section.key}>
                <section
                  id="testimonials"
                  className="border-t border-beige-300 bg-cream-50 py-8 sm:py-12 lg:py-16"
                >
                  <div className="mx-auto max-w-[1280px] px-3 sm:px-6 lg:px-8">
                    <SectionHeader
                      eyebrow="Community"
                      title={section.title}
                      subtitle={section.subtitle}
                    />
                    <div className="mt-6 grid gap-4 sm:mt-8 md:grid-cols-3">
                      {testimonials.map((t) => (
                        <blockquote
                          key={t.id}
                          className="flex flex-col justify-between rounded-[var(--radius-md)] border border-beige-300 bg-cream-100 p-5"
                        >
                          <p className="text-sm text-ink-900">
                            &ldquo;{t.body}&rdquo;
                          </p>
                          <footer className="mt-4 flex items-center justify-between border-t border-beige-300 pt-3 text-xs text-ink-600">
                            <span>
                              <strong className="font-semibold text-ink-900">
                                {t.authorName}
                              </strong>
                              {t.authorLocality ? ` · ${t.authorLocality}` : ""}
                            </span>
                            {t.isDemo && showDemoBadges ? (
                              <Badge variant="demo">Demo</Badge>
                            ) : null}
                          </footer>
                        </blockquote>
                      ))}
                    </div>
                  </div>
                </section>
                {maybeMidBanner}
              </div>
            );
          }

          case "newsletter": {
            return (
              <div key={section.key}>
                <section
                  id="newsletter"
                  className="mx-auto max-w-[1280px] px-3 pt-8 sm:px-6 sm:pt-10 lg:px-8"
                >
                  <div className="flex flex-col justify-between gap-6 rounded-[var(--radius-lg)] border border-beige-300 bg-beige-200/70 p-5 sm:p-8 lg:flex-row lg:items-center">
                    <div className="max-w-lg space-y-1.5">
                      <p className="text-eyebrow text-terracotta-600">
                        Newsletter
                      </p>
                      <h2 className="text-h2 text-ink-900">{section.title}</h2>
                      {section.subtitle ? (
                        <p className="text-sm text-ink-600">
                          {section.subtitle}
                        </p>
                      ) : null}
                    </div>
                    <NewsletterForm tone="light" />
                  </div>
                </section>
                {maybeMidBanner}
              </div>
            );
          }

          default:
            return maybeMidBanner;
        }
      })}

      {/* Fallback if no section matched mid-banner insertion point */}
      {showMidCarousel && midBannerAfterIdx === -1 ? midBannerEl : null}
    </div>
  );
}

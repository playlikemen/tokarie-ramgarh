import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { env } from "@/env";
import {
  ArrowRight,
  BadgeCheck,
  HandCoins,
  Headphones,
  ShieldCheck,
  Store,
} from "lucide-react";
import { SectionHeader } from "@/components/shared/section-header";
import { CategoryTile } from "@/components/store/category-tile";
import { MadeInRamgarhBand } from "@/components/store/made-in-ramgarh-band";
import { NewsletterForm } from "@/components/store/newsletter-form";
import { ProductCard } from "@/components/store/product-card";
import { SellerCard } from "@/components/store/seller-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  getCategoriesWithCounts,
  listBestsellerProducts,
  listFeaturedProducts,
  listNewestProducts,
  listProductsByVerifiedSellers,
} from "@/server/services/catalog";
import { getActiveCollections } from "@/server/services/collections";
import {
  listFeaturedSellers,
  listLocalitiesWithProducts,
} from "@/server/services/sellers";
import { getHomepageSettings } from "@/server/services/settings";
import { listActiveTestimonials } from "@/server/services/testimonials";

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

const showDemoBadges = process.env.NEXT_PUBLIC_SHOW_DEMO_BADGES !== "false";

export const metadata: Metadata = {
  alternates: {
    canonical: `${env.NEXT_PUBLIC_APP_URL}/`,
  },
};

export default async function HomePage() {
  const [
    homepage,
    categories,
    featured,
    bestsellers,
    newest,
    verifiedSellerProducts,
    featuredSellers,
    localities,
    collections,
    testimonials,
  ] = await Promise.all([
    getHomepageSettings(),
    getCategoriesWithCounts(),
    listFeaturedProducts(8),
    listBestsellerProducts(8),
    listNewestProducts(8),
    listProductsByVerifiedSellers(4),
    listFeaturedSellers(4),
    listLocalitiesWithProducts(),
    getActiveCollections(),
    listActiveTestimonials(),
  ]);

  const { hero, sections } = homepage;
  const spotlightSeller = featuredSellers[0] ?? null;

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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema).replace(/</g, "\\u003c") }}
      />
      {/* Quick Discovery Strip & Asymmetric Hero (inspired by mobile marketplace clarity) */}
      <section className="border-b border-beige-300 bg-cream-100 pt-5 pb-10 sm:pt-8 sm:pb-14 lg:py-16">
        <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:px-6 lg:px-8">
          {/* Quick Search + Scrollable Category Filter Pills */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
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
                className="flex min-w-0 max-w-full items-center gap-2 overflow-x-auto pb-1"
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

          <div className="grid items-center gap-8 rounded-[24px] border border-beige-300/80 bg-gradient-to-br from-cream-50 via-cream-100 to-terracotta-100/45 p-6 shadow-[var(--shadow-card)] sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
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
                  <Link href="/shop">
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
                  <Link href="/sellers">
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
        </div>
      </section>

      {/* Settings-driven ordered sections */}
      {sections.map((section) => {
        if (!section.enabled) return null;

        switch (section.key) {
          case "categories": {
            if (categories.length === 0) return null;
            return (
              <section
                key={section.key}
                id="categories"
                className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
              >
                <SectionHeader
                  eyebrow="Categories"
                  title={section.title}
                  subtitle={section.subtitle}
                  href="/categories"
                  linkLabel="View all"
                />
                <div className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:gap-5">
                  {categories.map((cat) => (
                    <CategoryTile key={cat.id} category={cat} variant="circle" />
                  ))}
                </div>
              </section>
            );
          }

          case "featured": {
            if (featured.length === 0) return null;
            return (
              <section
                key={section.key}
                id="featured"
                className="border-t border-beige-300/70 bg-cream-50/70 py-14 lg:py-20"
              >
                <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
                  <SectionHeader
                    eyebrow="Curated Picks"
                    title={section.title}
                    subtitle={section.subtitle}
                    href="/shop"
                    linkLabel="Shop all"
                  />
                  <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
                    {featured.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "bestsellers": {
            if (bestsellers.length === 0) return null;
            return (
              <section
                key={section.key}
                id="bestsellers"
                className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
              >
                <SectionHeader
                  eyebrow="Favourites"
                  title={section.title}
                  subtitle={section.subtitle}
                  href="/shop?sort=popular"
                  linkLabel="View popular"
                />
                <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
                  {bestsellers.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
              </section>
            );
          }

          case "recent": {
            if (newest.length === 0) return null;
            return (
              <section
                key={section.key}
                id="recent"
                className="border-t border-beige-300/70 bg-cream-50/70 py-14 lg:py-20"
              >
                <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
                  <SectionHeader
                    eyebrow="Fresh Listings"
                    title={section.title}
                    subtitle={section.subtitle}
                    href="/shop?sort=newest"
                    linkLabel="View newest"
                  />
                  <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
                    {newest.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "made_in_ramgarh": {
            return (
              <MadeInRamgarhBand
                key={section.key}
                title={section.title}
                subtitle={section.subtitle}
                localities={localities}
              />
            );
          }

          case "sellers_spotlight": {
            if (featuredSellers.length === 0) return null;
            return (
              <section
                key={section.key}
                id="sellers-spotlight"
                className="mx-auto max-w-[1280px] space-y-10 px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
              >
                <SectionHeader
                  eyebrow="Local Businesses"
                  title={section.title}
                  subtitle={section.subtitle}
                  href="/sellers"
                  linkLabel="All sellers"
                />

                {spotlightSeller ? (
                  <div className="grid items-center gap-6 rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)] lg:grid-cols-12 lg:p-8">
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
                            <BadgeCheck className="size-3" aria-hidden="true" />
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
                    featuredSellers.length === 3
                      ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                      : featuredSellers.length === 2
                        ? "grid gap-4 sm:grid-cols-2"
                        : "grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                  }
                >
                  {featuredSellers.map((seller) => (
                    <SellerCard key={seller.id} seller={seller} />
                  ))}
                </div>

                {verifiedSellerProducts.length > 0 ? (
                  <div className="space-y-4 pt-2">
                    <h3 className="text-h3 text-ink-900">
                      From Verified Local Sellers
                    </h3>
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:gap-6">
                      {verifiedSellerProducts.map((product) => (
                        <ProductCard key={product.id} product={product} />
                      ))}
                    </div>
                  </div>
                ) : null}
              </section>
            );
          }

          case "collections": {
            if (collections.length === 0) return null;
            const activeCol = collections[0]!;
            if (activeCol.products.length === 0) return null;
            return (
              <section
                key={section.key}
                id="collections"
                className="border-t border-beige-300 bg-beige-200/50 py-14 lg:py-20"
              >
                <div className="mx-auto max-w-[1280px] space-y-8 px-4 sm:px-6 lg:px-8">
                  <SectionHeader
                    eyebrow="Seasonal Edit"
                    title={activeCol.title}
                    subtitle={activeCol.description ?? section.subtitle}
                  />
                  <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:gap-6">
                    {activeCol.products.slice(0, 4).map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          case "why_tokrie": {
            return (
              <section
                key={section.key}
                id="why-tokrie"
                className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
              >
                <SectionHeader
                  eyebrow="Why Tokrie Ramgarh"
                  title={section.title}
                  subtitle={section.subtitle}
                />
                <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {WHY_TOKRE_POINTS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-5 shadow-[var(--shadow-card)]"
                      >
                        <div className="mb-3 flex size-10 items-center justify-center rounded-[var(--radius-sm)] bg-forest-100 text-forest-700">
                          <Icon className="size-5" aria-hidden="true" />
                        </div>
                        <h3 className="font-display text-lg text-ink-900">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 text-sm text-ink-600">
                          {item.body}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          }

          case "testimonials": {
            if (testimonials.length === 0) return null;
            return (
              <section
                key={section.key}
                id="testimonials"
                className="border-t border-beige-300 bg-cream-50 py-14 lg:py-20"
              >
                <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
                  <SectionHeader
                    eyebrow="Community"
                    title={section.title}
                    subtitle={section.subtitle}
                  />
                  <div className="mt-8 grid gap-4 md:grid-cols-3">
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
            );
          }

          case "newsletter": {
            return (
              <section
                key={section.key}
                id="newsletter"
                className="mx-auto max-w-[1280px] px-4 pt-10 sm:px-6 lg:px-8"
              >
                <div className="flex flex-col justify-between gap-6 rounded-[var(--radius-lg)] border border-beige-300 bg-beige-200/70 p-6 sm:p-8 lg:flex-row lg:items-center">
                  <div className="max-w-lg space-y-1.5">
                    <p className="text-eyebrow text-terracotta-600">
                      Newsletter
                    </p>
                    <h2 className="text-h2 text-ink-900">{section.title}</h2>
                    {section.subtitle ? (
                      <p className="text-sm text-ink-600">{section.subtitle}</p>
                    ) : null}
                  </div>
                  <NewsletterForm tone="light" />
                </div>
              </section>
            );
          }

          default:
            return null;
        }
      })}
    </div>
  );
}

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
      {/* Editorial Asymmetric Hero */}
      <section className="border-b border-beige-300 bg-cream-100 py-10 sm:py-14 lg:py-20">
        <div className="mx-auto grid max-w-[1280px] items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="space-y-5 lg:col-span-6">
            <p className="text-eyebrow text-terracotta-600">{hero.eyebrow}</p>
            <h1 className="text-display text-ink-900">{hero.title}</h1>
            <p className="max-w-xl text-base text-ink-600 sm:text-lg">
              {hero.subtitle}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild variant="primary" size="lg">
                <Link href="/shop">
                  <span>{hero.primaryCtaLabel}</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/sellers">
                  {hero.secondaryCtaLabel}
                </Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[15/8] w-full overflow-hidden rounded-[var(--radius-lg)] border border-beige-300 bg-beige-200 shadow-[var(--shadow-card)]">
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
                className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
              >
                <SectionHeader
                  eyebrow="Categories"
                  title={section.title}
                  subtitle={section.subtitle}
                  href="/categories"
                  linkLabel="All categories"
                />
                <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {categories.map((cat) => (
                    <CategoryTile key={cat.id} category={cat} />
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
                        className="object-contain"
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

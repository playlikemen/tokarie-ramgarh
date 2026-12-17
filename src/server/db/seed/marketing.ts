import "server-only";
import { eq } from "drizzle-orm";
import type { DbOrTx } from "@/server/db/client";
import {
  banners,
  collections,
  testimonials,
} from "@/server/db/schema/content";
import { coupons } from "@/server/db/schema/coupons";

export async function seedMarketing(
  db: DbOrTx,
  productIds: Map<string, string>,
): Promise<void> {
  // Banners (idempotent check by title + placement)
  const existingBanners = await db.select({ title: banners.title }).from(banners);
  const bannerTitles = new Set(existingBanners.map((b) => b.title));

  const seedBanners = [
    {
      placement: "hero" as const,
      title: "Discover the Taste and Treasures of Ramgarh.",
      subtitle:
        "Explore products made, grown, and crafted by local businesses and communities.",
      imageUrl: "/images/products/hero-bazaar.jpg",
      mobileImageUrl: "/images/products/hero-bazaar.jpg",
      ctaLabel: "Explore Products",
      ctaHref: "/shop",
      isActive: true,
      sortOrder: 0,
    },
    {
      placement: "hero" as const,
      title: "Pure Forest Honey & Pantry Tokris (Demo)",
      subtitle:
        "Harvested & packed by verified Ramgarh SHGs and local collectives.",
      imageUrl: "/images/products/pantry-gift-tokri.jpg",
      mobileImageUrl: "/images/products/forest-honey.jpg",
      ctaLabel: "Shop Pantry Deals",
      ctaHref: "/shop?sort=popular",
      isActive: true,
      sortOrder: 1,
    },
    {
      placement: "hero" as const,
      title: "Handwoven Bamboo & Tussar Craft (Demo)",
      subtitle:
        "Authentic artisan baskets, diyas, and handloom stoles from Ramgarh blocks.",
      imageUrl: "/images/products/tussar-dupatta.jpg",
      mobileImageUrl: "/images/products/bamboo-tokri.jpg",
      ctaLabel: "Explore Makers",
      ctaHref: "/sellers",
      isActive: true,
      sortOrder: 2,
    },
    {
      placement: "promo_strip" as const,
      title: "Free Delivery Above ₹499 (Demo)",
      subtitle: "Across serviceable Ramgarh district PIN codes with COD available.",
      imageUrl: "/images/products/bamboo-tokri.jpg",
      mobileImageUrl: "/images/products/bamboo-tokri.jpg",
      ctaLabel: "Browse Deals",
      ctaHref: "/shop?discount=1",
      isActive: true,
      sortOrder: 0,
    },
    {
      placement: "promo_strip" as const,
      title: "First Order Offer: WELCOME10 (Demo)",
      subtitle: "Use code WELCOME10 at checkout for 10% off up to ₹100.",
      imageUrl: "/images/products/chai-gift-box.jpg",
      mobileImageUrl: "/images/products/chai-gift-box.jpg",
      ctaLabel: "Shop Now",
      ctaHref: "/shop",
      isActive: true,
      sortOrder: 1,
    },
    {
      placement: "homepage_mid" as const,
      title: "Sell Your Local Craft on Ramgarh की Tokrie",
      subtitle: "SHGs, FPOs, farmers & artisans from all 6 blocks can apply online.",
      imageUrl: "/images/products/loom-brass-box.jpg",
      mobileImageUrl: "/images/products/brass-diya.jpg",
      ctaLabel: "Sell With Us",
      ctaHref: "/sell-with-us",
      isActive: true,
      sortOrder: 0,
    },
    {
      placement: "category_top" as const,
      title: "Verified Ramgarh Producer Bazaar (Demo)",
      subtitle: "Filter by locality, price, or deals across all active listings.",
      imageUrl: "/images/products/grain-taster-pack.jpg",
      mobileImageUrl: "/images/products/grain-taster-pack.jpg",
      ctaLabel: "View Discounts",
      ctaHref: "/shop?discount=1",
      isActive: true,
      sortOrder: 0,
    },
  ];

  for (const b of seedBanners) {
    if (!bannerTitles.has(b.title)) {
      await db.insert(banners).values(b);
    }
  }

  // Seasonal collection
  const featuredIds = [
    productIds.get("demo-ramgarh-pantry-gift-tokri"),
    productIds.get("demo-handwoven-bamboo-tokri"),
    productIds.get("demo-raw-multiflora-forest-honey"),
    productIds.get("demo-whole-wheat-jaggery-thekua"),
  ].filter((id): id is string => Boolean(id));

  await db
    .insert(collections)
    .values({
      slug: "festive-bazaar-collection-demo",
      title: "Festive Bazaar Edit (Demo)",
      description:
        "Sample seasonal collection combining handloom, pantry jars, and woven baskets.",
      imageUrl: "/images/products/pantry-gift-tokri.jpg",
      productIds: featuredIds,
      isActive: true,
      sortOrder: 1,
    })
    .onConflictDoNothing({ target: collections.slug });

  // Coupons: WELCOME10, FLAT50, EXPIRED5
  const now = new Date();
  const oneYearLater = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
  const tenDaysAgo = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const seedCoupons = [
    {
      code: "WELCOME10",
      description: "10% off on your first order (up to ₹100)",
      type: "percentage" as const,
      value: 10,
      minOrderPaise: 0,
      maxDiscountPaise: 10000,
      startsAt: thirtyDaysAgo,
      endsAt: oneYearLater,
      usageLimit: null,
      perCustomerLimit: 1,
      firstOrderOnly: true,
      scope: "all" as const,
      isActive: true,
    },
    {
      code: "FLAT50",
      description: "₹50 off on orders of ₹499 or more",
      type: "fixed" as const,
      value: 5000,
      minOrderPaise: 49900,
      maxDiscountPaise: 5000,
      startsAt: thirtyDaysAgo,
      endsAt: oneYearLater,
      usageLimit: null,
      perCustomerLimit: null,
      firstOrderOnly: false,
      scope: "all" as const,
      isActive: true,
    },
    {
      code: "EXPIRED5",
      description: "Expired coupon for testing validation",
      type: "percentage" as const,
      value: 5,
      minOrderPaise: 0,
      maxDiscountPaise: 5000,
      startsAt: thirtyDaysAgo,
      endsAt: tenDaysAgo,
      usageLimit: null,
      perCustomerLimit: null,
      firstOrderOnly: false,
      scope: "all" as const,
      isActive: true,
    },
  ];

  for (const c of seedCoupons) {
    await db
      .insert(coupons)
      .values(c)
      .onConflictDoNothing({ target: coupons.code });
  }

  // 3 demo testimonials (clearly marked)
  const existingTestimonials = await db
    .select({ id: testimonials.id })
    .from(testimonials)
    .where(eq(testimonials.isDemo, true));

  if (existingTestimonials.length === 0) {
    await db.insert(testimonials).values([
      {
        authorName: "Demo Customer A",
        authorLocality: "Demo Town",
        body: "Sample testimonial — replace before launch with verified customer feedback.",
        isActive: true,
        isDemo: true,
        sortOrder: 1,
      },
      {
        authorName: "Demo Customer B",
        authorLocality: "Demo Block A",
        body: "Sample testimonial — replace before launch with verified customer feedback.",
        isActive: true,
        isDemo: true,
        sortOrder: 2,
      },
      {
        authorName: "Demo Customer C",
        authorLocality: "Demo Block B",
        body: "Sample testimonial — replace before launch with verified customer feedback.",
        isActive: true,
        isDemo: true,
        sortOrder: 3,
      },
    ]);
  }
}

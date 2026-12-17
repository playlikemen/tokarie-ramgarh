import "server-only";
import { and, asc, desc, eq, gte, isNull, lte, or } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/server/db/client";
import { banners } from "@/server/db/schema/content";

export type BannerPlacement =
  | "hero"
  | "promo_strip"
  | "category_top"
  | "homepage_mid";

export interface StorefrontBanner {
  id: string;
  placement: BannerPlacement;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  sortOrder: number;
}

export interface BannersByPlacement {
  hero: StorefrontBanner[];
  promo_strip: StorefrontBanner[];
  category_top: StorefrontBanner[];
  homepage_mid: StorefrontBanner[];
}

export async function getActiveBanners(
  placement?: BannerPlacement,
): Promise<StorefrontBanner[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("banners", "homepage");

  const now = new Date();
  const conditions = [
    eq(banners.isActive, true),
    or(isNull(banners.startsAt), lte(banners.startsAt, now)),
    or(isNull(banners.endsAt), gte(banners.endsAt, now)),
  ];
  if (placement) {
    conditions.push(eq(banners.placement, placement));
  }

  return db
    .select({
      id: banners.id,
      placement: banners.placement,
      title: banners.title,
      subtitle: banners.subtitle,
      imageUrl: banners.imageUrl,
      mobileImageUrl: banners.mobileImageUrl,
      ctaLabel: banners.ctaLabel,
      ctaHref: banners.ctaHref,
      sortOrder: banners.sortOrder,
    })
    .from(banners)
    .where(and(...conditions))
    .orderBy(asc(banners.sortOrder), desc(banners.createdAt));
}

export async function getActiveBannersByPlacement(): Promise<BannersByPlacement> {
  const rows = await getActiveBanners();
  const grouped: BannersByPlacement = {
    hero: [],
    promo_strip: [],
    category_top: [],
    homepage_mid: [],
  };
  for (const row of rows) {
    grouped[row.placement].push(row);
  }
  return grouped;
}

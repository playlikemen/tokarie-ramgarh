import type { MetadataRoute } from "next";
import { and, eq, isNull } from "drizzle-orm";
import { env } from "@/env";
import { db } from "@/server/db/client";
import { categories, products, sellers } from "@/server/db/schema/catalog";
import { contentPages } from "@/server/db/schema/content";
import { localities } from "@/server/db/schema/geo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const isProd = env.NODE_ENV === "production";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/categories`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/sellers`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/sell-with-us`, changeFrequency: "monthly", priority: 0.6 },
  ];

  let catRows: Array<{ slug: string; updatedAt: Date }> = [];
  let prodRows: Array<{ slug: string; updatedAt: Date; isDemo: boolean }> = [];
  let sellerRows: Array<{ slug: string; updatedAt: Date; isDemo: boolean }> = [];
  let locRows: Array<{ slug: string; updatedAt: Date; isDemo: boolean }> = [];
  let pageRows: Array<{ slug: string; updatedAt: Date }> = [];

  try {
    [catRows, prodRows, sellerRows, locRows, pageRows] = await Promise.all([
      db
        .select({ slug: categories.slug, updatedAt: categories.updatedAt })
        .from(categories)
        .where(eq(categories.isActive, true)),
      db
        .select({
          slug: products.slug,
          updatedAt: products.updatedAt,
          isDemo: products.isDemo,
        })
        .from(products)
        .innerJoin(sellers, eq(products.sellerId, sellers.id))
        .where(
          and(
            eq(products.status, "active"),
            isNull(products.archivedAt),
            eq(sellers.status, "active"),
          ),
        ),
      db
        .select({
          slug: sellers.slug,
          updatedAt: sellers.updatedAt,
          isDemo: sellers.isDemo,
        })
        .from(sellers)
        .where(eq(sellers.status, "active")),
      db
        .select({
          slug: localities.slug,
          updatedAt: localities.updatedAt,
          isDemo: localities.isDemo,
        })
        .from(localities)
        .where(eq(localities.isActive, true)),
      db
        .select({ slug: contentPages.slug, updatedAt: contentPages.updatedAt })
        .from(contentPages),
    ]);
  } catch {
    // Allow offline static build if database is unreachable
  }

  const categoryUrls: MetadataRoute.Sitemap = catRows.map((c) => ({
    url: `${baseUrl}/categories/${c.slug}`,
    lastModified: c.updatedAt,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const productUrls: MetadataRoute.Sitemap = prodRows
    .filter((p) => !isProd || !p.isDemo)
    .map((p) => ({
      url: `${baseUrl}/products/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "daily",
      priority: 0.85,
    }));

  const sellerUrls: MetadataRoute.Sitemap = sellerRows
    .filter((s) => !isProd || !s.isDemo)
    .map((s) => ({
      url: `${baseUrl}/sellers/${s.slug}`,
      lastModified: s.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  const localityUrls: MetadataRoute.Sitemap = locRows
    .filter((l) => !isProd || !l.isDemo)
    .map((l) => ({
      url: `${baseUrl}/localities/${l.slug}`,
      lastModified: l.updatedAt,
      changeFrequency: "weekly",
      priority: 0.65,
    }));

  const contentUrls: MetadataRoute.Sitemap = pageRows.map((p) => ({
    url: `${baseUrl}/${p.slug}`,
    lastModified: p.updatedAt,
    changeFrequency: "monthly",
    priority: 0.5,
  }));

  return [
    ...staticRoutes,
    ...categoryUrls,
    ...productUrls,
    ...sellerUrls,
    ...localityUrls,
    ...contentUrls,
  ];
}

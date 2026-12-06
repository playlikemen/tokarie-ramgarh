import "server-only";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/server/db/client";
import { products, sellers } from "@/server/db/schema/catalog";
import { localities } from "@/server/db/schema/geo";

export interface PublicSellerCard {
  id: string;
  slug: string;
  businessName: string;
  description: string | null;
  story: string | null;
  profileImageUrl: string | null;
  logoUrl: string | null;
  verification: "unverified" | "verified" | "rejected";
  isFeatured: boolean;
  isDemo: boolean;
  localityName: string | null;
  localitySlug: string | null;
  productCount: number;
}

export async function listFeaturedSellers(
  limit = 4,
): Promise<PublicSellerCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("sellers", "homepage");

  const rows = await db
    .select({
      id: sellers.id,
      slug: sellers.slug,
      businessName: sellers.businessName,
      description: sellers.description,
      story: sellers.story,
      profileImageUrl: sellers.profileImageUrl,
      logoUrl: sellers.logoUrl,
      verification: sellers.verification,
      isFeatured: sellers.isFeatured,
      isDemo: sellers.isDemo,
      localityName: localities.name,
      localitySlug: localities.slug,
      productCount: sql<number>`count(${products.id})::int`,
    })
    .from(sellers)
    .leftJoin(localities, eq(sellers.localityId, localities.id))
    .leftJoin(
      products,
      and(
        eq(products.sellerId, sellers.id),
        eq(products.status, "active"),
        isNull(products.archivedAt),
      ),
    )
    .where(and(eq(sellers.status, "active"), eq(sellers.isFeatured, true)))
    .groupBy(sellers.id, localities.name, localities.slug)
    .orderBy(desc(sellers.verification), asc(sellers.businessName))
    .limit(limit);

  return rows;
}

export interface LocalitySummary {
  id: string;
  name: string;
  slug: string;
  type: "block" | "town" | "village" | "locality";
  isDemo: boolean;
  productCount: number;
}

/**
 * Returns only active localities that actually have active products (via origin or seller locality).
 */
export async function listLocalitiesWithProducts(): Promise<LocalitySummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("localities", "products", "sellers");

  const rows = await db
    .select({
      id: localities.id,
      name: localities.name,
      slug: localities.slug,
      type: localities.type,
      isDemo: localities.isDemo,
      sortOrder: localities.sortOrder,
      productCount: sql<number>`count(distinct ${products.id})::int`,
    })
    .from(localities)
    .leftJoin(sellers, eq(sellers.localityId, localities.id))
    .innerJoin(
      products,
      and(
        eq(products.status, "active"),
        isNull(products.archivedAt),
        sql`(${products.originLocalityId} = ${localities.id} OR ${products.sellerId} = ${sellers.id})`,
      ),
    )
    .where(eq(localities.isActive, true))
    .groupBy(localities.id)
    .having(sql`count(distinct ${products.id}) > 0`)
    .orderBy(asc(localities.sortOrder), asc(localities.name));

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    type: r.type,
    isDemo: r.isDemo,
    productCount: r.productCount,
  }));
}

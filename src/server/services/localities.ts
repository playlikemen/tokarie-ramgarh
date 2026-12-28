import "server-only";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/server/db/client";
import { products, sellers, slugRedirects } from "@/server/db/schema/catalog";
import { localities } from "@/server/db/schema/geo";
import { hydrateProductCards, type ProductCardItem } from "./catalog";
import type { PublicSellerCard } from "./sellers";

export interface LocalityDetail {
  id: string;
  name: string;
  slug: string;
  type: "block" | "town" | "village" | "locality";
  district: string;
  pincodes: string[];
  description: string | null;
  isDemo: boolean;
  products: ProductCardItem[];
  sellers: PublicSellerCard[];
}

export type LocalityLookupResult =
  | { status: "found"; locality: LocalityDetail }
  | { status: "redirect"; slug: string }
  | { status: "not_found" };

export async function listAllActiveLocalities(): Promise<
  Array<{ id: string; name: string; slug: string; type: string; isDemo: boolean }>
> {
  "use cache";
  cacheLife("hours");
  cacheTag("localities");

  return db
    .select({
      id: localities.id,
      name: localities.name,
      slug: localities.slug,
      type: localities.type,
      isDemo: localities.isDemo,
    })
    .from(localities)
    .where(eq(localities.isActive, true))
    .orderBy(asc(localities.sortOrder), asc(localities.name));
}

export const LOCALITY_DETAIL_PRODUCT_LIMIT = 48;

export async function getLocalityDetailBySlug(
  slug: string,
): Promise<LocalityLookupResult> {
  "use cache";
  cacheLife("hours");
  cacheTag("localities", `locality:${slug}`, "products", "sellers");

  const [loc] = await db
    .select({
      id: localities.id,
      name: localities.name,
      slug: localities.slug,
      type: localities.type,
      district: localities.district,
      pincodes: localities.pincodes,
      description: localities.description,
      isDemo: localities.isDemo,
    })
    .from(localities)
    .where(and(eq(localities.slug, slug), eq(localities.isActive, true)))
    .limit(1);

  if (!loc) {
    const [redir] = await db
      .select({ entityId: slugRedirects.entityId })
      .from(slugRedirects)
      .where(
        and(
          eq(slugRedirects.entityType, "locality"),
          eq(slugRedirects.oldSlug, slug),
        ),
      )
      .limit(1);

    if (redir) {
      const [target] = await db
        .select({ slug: localities.slug })
        .from(localities)
        .where(
          and(eq(localities.id, redir.entityId), eq(localities.isActive, true)),
        )
        .limit(1);
      if (target) return { status: "redirect", slug: target.slug };
    }

    return { status: "not_found" };
  }

  const [hydratedProducts, sellerRows] = await Promise.all([
    db
      .select({ id: products.id })
      .from(products)
      .innerJoin(sellers, eq(products.sellerId, sellers.id))
      .where(
        and(
          eq(products.status, "active"),
          isNull(products.archivedAt),
          eq(sellers.status, "active"),
          sql`(${products.originLocalityId} = ${loc.id} OR ${sellers.localityId} = ${loc.id})`,
        ),
      )
      .orderBy(desc(products.isFeatured), desc(products.soldCount), desc(products.createdAt))
      .limit(LOCALITY_DETAIL_PRODUCT_LIMIT)
      .then((productIdRows) =>
        hydrateProductCards(productIdRows.map((p) => p.id)),
      ),
    db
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
        productCount: sql<number>`count(${products.id})::int`,
      })
      .from(sellers)
      .leftJoin(
        products,
        and(
          eq(products.sellerId, sellers.id),
          eq(products.status, "active"),
          isNull(products.archivedAt),
        ),
      )
      .where(and(eq(sellers.status, "active"), eq(sellers.localityId, loc.id)))
      .groupBy(sellers.id)
      .orderBy(desc(sellers.verification), asc(sellers.businessName)),
  ]);

  return {
    status: "found",
    locality: {
      ...loc,
      pincodes: loc.pincodes ?? [],
      products: hydratedProducts,
      sellers: sellerRows.map((s) => ({
        ...s,
        localityName: loc.name,
        localitySlug: loc.slug,
      })),
    },
  };
}

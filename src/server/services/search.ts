import "server-only";
import { and, desc, eq, isNull, or, sql } from "drizzle-orm";
import type { CatalogFilters } from "@/lib/catalog-filters";
import { db } from "@/server/db/client";
import { categories, products, sellers } from "@/server/db/schema/catalog";
import {
  listProducts,
  type ProductListingResult,
} from "@/server/services/catalog";

export interface SearchSuggestionGroups {
  products: Array<{ slug: string; name: string; pricePaise: number }>;
  categories: Array<{ slug: string; name: string }>;
  sellers: Array<{ slug: string; name: string }>;
}

export interface SearchPageResult extends ProductListingResult {
  didYouMean: string | null;
}

export async function getSearchSuggestions(
  rawQuery: string,
): Promise<SearchSuggestionGroups> {
  const q = rawQuery.trim();
  if (q.length < 2) {
    return { products: [], categories: [], sellers: [] };
  }

  const prefixPattern = `${q}%`;
  const containsPattern = `%${q}%`;

  const [prodRows, catRows, sellerRows] = await Promise.all([
    db
      .select({
        slug: products.slug,
        name: products.name,
        pricePaise: products.minPricePaise,
      })
      .from(products)
      .innerJoin(sellers, eq(products.sellerId, sellers.id))
      .where(
        and(
          eq(products.status, "active"),
          isNull(products.archivedAt),
          eq(sellers.status, "active"),
          or(
            sql`unaccent(${products.name}) ILIKE unaccent(${containsPattern})`,
            sql`similarity(unaccent(${products.name}), unaccent(${q})) > 0.25`,
          ),
        ),
      )
      .orderBy(
        sql`CASE WHEN unaccent(${products.name}) ILIKE unaccent(${prefixPattern}) THEN 0 ELSE 1 END ASC`,
        desc(sql`similarity(unaccent(${products.name}), unaccent(${q}))`),
      )
      .limit(4),
    db
      .select({
        slug: categories.slug,
        name: categories.name,
      })
      .from(categories)
      .where(
        and(
          eq(categories.isActive, true),
          or(
            sql`unaccent(${categories.name}) ILIKE unaccent(${containsPattern})`,
            sql`similarity(unaccent(${categories.name}), unaccent(${q})) > 0.25`,
          ),
        ),
      )
      .orderBy(
        desc(sql`similarity(unaccent(${categories.name}), unaccent(${q}))`),
      )
      .limit(2),
    db
      .select({
        slug: sellers.slug,
        name: sellers.businessName,
      })
      .from(sellers)
      .where(
        and(
          eq(sellers.status, "active"),
          or(
            sql`unaccent(${sellers.businessName}) ILIKE unaccent(${containsPattern})`,
            sql`similarity(unaccent(${sellers.businessName}), unaccent(${q})) > 0.25`,
          ),
        ),
      )
      .orderBy(
        desc(sql`similarity(unaccent(${sellers.businessName}), unaccent(${q}))`),
      )
      .limit(2),
  ]);

  return {
    products: prodRows,
    categories: catRows,
    sellers: sellerRows,
  };
}

export async function searchCatalog(
  filters: CatalogFilters,
): Promise<SearchPageResult> {
  const result = await listProducts(filters);
  let didYouMean: string | null = null;

  const q = filters.q?.trim();
  if (q && (result.total === 0 || result.usedTrigramFallback)) {
    const [closest] = await db
      .select({
        name: products.name,
        sim: sql<number>`similarity(unaccent(${products.name}), unaccent(${q}))`,
      })
      .from(products)
      .innerJoin(sellers, eq(products.sellerId, sellers.id))
      .where(
        and(
          eq(products.status, "active"),
          isNull(products.archivedAt),
          eq(sellers.status, "active"),
          sql`similarity(unaccent(${products.name}), unaccent(${q})) > 0.18`,
        ),
      )
      .orderBy(
        desc(sql`similarity(unaccent(${products.name}), unaccent(${q}))`),
      )
      .limit(1);

    if (closest && closest.name.toLowerCase() !== q.toLowerCase()) {
      didYouMean = closest.name;
    }
  }

  return {
    ...result,
    didYouMean,
  };
}

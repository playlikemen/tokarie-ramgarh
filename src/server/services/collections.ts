import "server-only";
import { and, asc, eq, isNull, lte, gte, or } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/server/db/client";
import { collections } from "@/server/db/schema/content";
import { hydrateProductCards, type ProductCardItem } from "./catalog";

export interface ActiveCollectionItem {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  imageUrl: string | null;
  products: ProductCardItem[];
}

export async function getActiveCollections(): Promise<ActiveCollectionItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("collections", "homepage", "products");

  const now = new Date();
  const rows = await db
    .select({
      id: collections.id,
      slug: collections.slug,
      title: collections.title,
      description: collections.description,
      imageUrl: collections.imageUrl,
      productIds: collections.productIds,
    })
    .from(collections)
    .where(
      and(
        eq(collections.isActive, true),
        or(isNull(collections.startsAt), lte(collections.startsAt, now)),
        or(isNull(collections.endsAt), gte(collections.endsAt, now)),
      ),
    )
    .orderBy(asc(collections.sortOrder), asc(collections.title));

  const unionIds = [...new Set(rows.flatMap((row) => row.productIds))];
  const cards = await hydrateProductCards(unionIds);
  const byId = new Map(cards.map((card) => [card.id, card]));

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    imageUrl: row.imageUrl,
    products: row.productIds
      .map((id) => byId.get(id))
      .filter((item): item is ProductCardItem => Boolean(item)),
  }));
}

import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/server/db/client";
import { products, sellers } from "@/server/db/schema/catalog";
import { wishlistItems, wishlists } from "@/server/db/schema/engagement";
import { AppError } from "@/server/errors";
import { hydrateProductCards, type ProductCardItem } from "./catalog";

async function ensureWishlistId(userId: string): Promise<string> {
  const [existing] = await db
    .select({ id: wishlists.id })
    .from(wishlists)
    .where(eq(wishlists.userId, userId))
    .limit(1);

  if (existing) return existing.id;

  const [created] = await db
    .insert(wishlists)
    .values({ userId })
    .onConflictDoNothing({ target: wishlists.userId })
    .returning({ id: wishlists.id });

  if (created) return created.id;

  const [retry] = await db
    .select({ id: wishlists.id })
    .from(wishlists)
    .where(eq(wishlists.userId, userId))
    .limit(1);

  if (!retry) {
    throw new Error("Unable to initialize wishlist");
  }
  return retry.id;
}

export async function getWishlistProductIds(userId: string): Promise<string[]> {
  const rows = await db
    .select({ productId: wishlistItems.productId })
    .from(wishlists)
    .innerJoin(wishlistItems, eq(wishlistItems.wishlistId, wishlists.id))
    .where(eq(wishlists.userId, userId))
    .orderBy(desc(wishlistItems.createdAt));

  return rows.map((r) => r.productId);
}

export async function listWishlistProducts(
  userId: string,
): Promise<ProductCardItem[]> {
  const ids = await getWishlistProductIds(userId);
  if (ids.length === 0) return [];
  return hydrateProductCards(ids);
}

export async function toggleWishlistItem(
  userId: string,
  productId: string,
): Promise<{ wishlisted: boolean; productId: string }> {
  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .innerJoin(sellers, eq(products.sellerId, sellers.id))
    .where(
      and(
        eq(products.id, productId),
        eq(products.status, "active"),
        isNull(products.archivedAt),
        eq(sellers.status, "active"),
      ),
    )
    .limit(1);

  if (!product) {
    throw AppError.notFound("Product not found.");
  }

  const wishlistId = await ensureWishlistId(userId);

  const deleted = await db
    .delete(wishlistItems)
    .where(
      and(
        eq(wishlistItems.wishlistId, wishlistId),
        eq(wishlistItems.productId, productId),
      ),
    )
    .returning({ productId: wishlistItems.productId });

  if (deleted.length > 0) {
    return { wishlisted: false, productId };
  }

  await db
    .insert(wishlistItems)
    .values({ wishlistId, productId })
    .onConflictDoNothing();

  return { wishlisted: true, productId };
}

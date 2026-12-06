import "server-only";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/server/db/client";
import {
  categories,
  productImages,
  productVariants,
  products,
  sellers,
} from "@/server/db/schema/catalog";
import { localities } from "@/server/db/schema/geo";
import { inventory } from "@/server/db/schema/inventory";

export interface ProductCardItem {
  id: string;
  slug: string;
  name: string;
  minPricePaise: number;
  maxMrpPaise: number;
  isFeatured: boolean;
  isBestseller: boolean;
  isNew: boolean;
  isDemo: boolean;
  createdAt: Date;
  ratingAvg: string;
  ratingCount: number;
  categoryName: string;
  categorySlug: string;
  sellerName: string;
  sellerSlug: string;
  sellerVerified: boolean;
  originLocalityName: string | null;
  originLocalitySlug: string | null;
  imageUrl: string | null;
  imageAlt: string;
  isPlaceholderImage: boolean;
  availableStock: number;
  lowStockThreshold: number;
  defaultVariantId: string | null;
}

export interface CategorySummary {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  productCount: number;
  children: CategorySummary[];
}

export async function getCategoriesWithCounts(): Promise<CategorySummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories", "products");

  const catRows = await db
    .select({
      id: categories.id,
      parentId: categories.parentId,
      name: categories.name,
      slug: categories.slug,
      description: categories.description,
      imageUrl: categories.imageUrl,
      sortOrder: categories.sortOrder,
    })
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder), asc(categories.name));

  const countRows = await db
    .select({
      categoryId: products.categoryId,
      cnt: sql<number>`count(*)::int`,
    })
    .from(products)
    .where(and(eq(products.status, "active"), isNull(products.archivedAt)))
    .groupBy(products.categoryId);

  const directCounts = new Map(countRows.map((r) => [r.categoryId, r.cnt]));
  const nodeMap = new Map<string, CategorySummary>();

  for (const row of catRows) {
    nodeMap.set(row.id, {
      ...row,
      productCount: directCounts.get(row.id) ?? 0,
      children: [],
    });
  }

  const roots: CategorySummary[] = [];
  for (const node of nodeMap.values()) {
    if (node.parentId && nodeMap.has(node.parentId)) {
      const parent = nodeMap.get(node.parentId)!;
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  for (const root of roots) {
    const childSum = root.children.reduce((sum, c) => sum + c.productCount, 0);
    root.productCount += childSum;
  }

  return roots;
}

export async function hydrateProductCards(
  productIds: string[],
): Promise<ProductCardItem[]> {
  if (productIds.length === 0) return [];

  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      minPricePaise: products.minPricePaise,
      maxMrpPaise: products.maxMrpPaise,
      isFeatured: products.isFeatured,
      isBestseller: products.isBestseller,
      isDemo: products.isDemo,
      createdAt: products.createdAt,
      ratingAvg: products.ratingAvg,
      ratingCount: products.ratingCount,
      categoryName: categories.name,
      categorySlug: categories.slug,
      sellerName: sellers.businessName,
      sellerSlug: sellers.slug,
      sellerVerification: sellers.verification,
      originLocalityName: localities.name,
      originLocalitySlug: localities.slug,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .innerJoin(sellers, eq(products.sellerId, sellers.id))
    .leftJoin(localities, eq(products.originLocalityId, localities.id))
    .where(
      and(
        inArray(products.id, productIds),
        eq(products.status, "active"),
        isNull(products.archivedAt),
        eq(sellers.status, "active"),
      ),
    );

  if (rows.length === 0) return [];

  const imageRows = await db
    .select({
      productId: productImages.productId,
      url: productImages.url,
      alt: productImages.alt,
      isPlaceholder: productImages.isPlaceholder,
      sortOrder: productImages.sortOrder,
    })
    .from(productImages)
    .where(inArray(productImages.productId, productIds))
    .orderBy(asc(productImages.sortOrder));

  const primaryImageByProduct = new Map<
    string,
    { url: string; alt: string; isPlaceholder: boolean }
  >();
  for (const img of imageRows) {
    if (!primaryImageByProduct.has(img.productId)) {
      primaryImageByProduct.set(img.productId, {
        url: img.url,
        alt: img.alt,
        isPlaceholder: img.isPlaceholder,
      });
    }
  }

  const stockRows = await db
    .select({
      productId: productVariants.productId,
      variantId: productVariants.id,
      isDefault: productVariants.isDefault,
      onHand: inventory.onHand,
      reserved: inventory.reserved,
      lowStockThreshold: inventory.lowStockThreshold,
      sortOrder: productVariants.sortOrder,
    })
    .from(productVariants)
    .leftJoin(inventory, eq(productVariants.id, inventory.variantId))
    .where(
      and(
        inArray(productVariants.productId, productIds),
        eq(productVariants.isActive, true),
      ),
    )
    .orderBy(asc(productVariants.sortOrder));

  const stockByProduct = new Map<
    string,
    { totalAvail: number; threshold: number; defaultVariantId: string | null }
  >();
  for (const sr of stockRows) {
    const avail = Math.max(0, (sr.onHand ?? 0) - (sr.reserved ?? 0));
    const current = stockByProduct.get(sr.productId) ?? {
      totalAvail: 0,
      threshold: sr.lowStockThreshold ?? 5,
      defaultVariantId: null,
    };
    current.totalAvail += avail;
    if (sr.isDefault || !current.defaultVariantId) {
      if (avail > 0 || !current.defaultVariantId) {
        current.defaultVariantId = sr.variantId;
      }
    }
    if (sr.lowStockThreshold !== null && sr.lowStockThreshold !== undefined) {
      current.threshold = Math.min(current.threshold, sr.lowStockThreshold);
    }
    stockByProduct.set(sr.productId, current);
  }

  const nowMs = Date.now();
  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;
  const byId = new Map<string, ProductCardItem>();
  for (const r of rows) {
    const img = primaryImageByProduct.get(r.id);
    const stk = stockByProduct.get(r.id);
    byId.set(r.id, {
      id: r.id,
      slug: r.slug,
      name: r.name,
      minPricePaise: r.minPricePaise,
      maxMrpPaise: r.maxMrpPaise,
      isFeatured: r.isFeatured,
      isBestseller: r.isBestseller,
      isNew: nowMs - r.createdAt.getTime() < fourteenDaysMs,
      isDemo: r.isDemo,
      createdAt: r.createdAt,
      ratingAvg: r.ratingAvg,
      ratingCount: r.ratingCount,
      categoryName: r.categoryName,
      categorySlug: r.categorySlug,
      sellerName: r.sellerName,
      sellerSlug: r.sellerSlug,
      sellerVerified: r.sellerVerification === "verified",
      originLocalityName: r.originLocalityName,
      originLocalitySlug: r.originLocalitySlug,
      imageUrl: img?.url ?? null,
      imageAlt: img?.alt ?? r.name,
      isPlaceholderImage: img?.isPlaceholder ?? true,
      availableStock: stk?.totalAvail ?? 0,
      lowStockThreshold: stk?.threshold ?? 5,
      defaultVariantId: stk?.defaultVariantId ?? null,
    });
  }

  return productIds
    .map((id) => byId.get(id))
    .filter((item): item is ProductCardItem => Boolean(item));
}

export async function listFeaturedProducts(
  limit = 8,
): Promise<ProductCardItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", "homepage");

  const rows = await db
    .select({ id: products.id })
    .from(products)
    .innerJoin(sellers, eq(products.sellerId, sellers.id))
    .where(
      and(
        eq(products.status, "active"),
        isNull(products.archivedAt),
        eq(products.isFeatured, true),
        eq(sellers.status, "active"),
      ),
    )
    .orderBy(desc(products.createdAt))
    .limit(limit);

  return hydrateProductCards(rows.map((r) => r.id));
}

export async function listBestsellerProducts(
  limit = 8,
): Promise<ProductCardItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", "homepage");

  const rows = await db
    .select({ id: products.id })
    .from(products)
    .innerJoin(sellers, eq(products.sellerId, sellers.id))
    .where(
      and(
        eq(products.status, "active"),
        isNull(products.archivedAt),
        eq(products.isBestseller, true),
        eq(sellers.status, "active"),
      ),
    )
    .orderBy(desc(products.soldCount), desc(products.createdAt))
    .limit(limit);

  return hydrateProductCards(rows.map((r) => r.id));
}

export async function listNewestProducts(
  limit = 8,
): Promise<ProductCardItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", "homepage");

  const rows = await db
    .select({ id: products.id })
    .from(products)
    .innerJoin(sellers, eq(products.sellerId, sellers.id))
    .where(
      and(
        eq(products.status, "active"),
        isNull(products.archivedAt),
        eq(sellers.status, "active"),
      ),
    )
    .orderBy(desc(products.createdAt))
    .limit(limit);

  return hydrateProductCards(rows.map((r) => r.id));
}

export async function listProductsByVerifiedSellers(
  limit = 8,
): Promise<ProductCardItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", "sellers", "homepage");

  const rows = await db
    .select({ id: products.id })
    .from(products)
    .innerJoin(sellers, eq(products.sellerId, sellers.id))
    .where(
      and(
        eq(products.status, "active"),
        isNull(products.archivedAt),
        eq(sellers.status, "active"),
        eq(sellers.verification, "verified"),
      ),
    )
    .orderBy(desc(products.isFeatured), desc(products.createdAt))
    .limit(limit);

  return hydrateProductCards(rows.map((r) => r.id));
}

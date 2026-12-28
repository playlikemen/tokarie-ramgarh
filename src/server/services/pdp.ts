import "server-only";
import { and, asc, desc, eq, isNull, ne, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/server/db/client";
import { user } from "@/server/db/schema/auth";
import {
  categories,
  productImages,
  type ExternalBuyLink,
  type ProductSpecification,
  productVariants,
  products,
  sellers,
  slugRedirects,
} from "@/server/db/schema/catalog";
import { reviews } from "@/server/db/schema/engagement";
import { localities } from "@/server/db/schema/geo";
import { inventory } from "@/server/db/schema/inventory";
import { hydrateProductCards, type ProductCardItem } from "./catalog";

export interface PdpVariant {
  id: string;
  sku: string;
  name: string;
  optionValues: Record<string, string>;
  mrpPaise: number;
  pricePaise: number;
  weightGrams: number | null;
  lengthMm: number | null;
  widthMm: number | null;
  heightMm: number | null;
  isDefault: boolean;
  availableStock: number;
  lowStockThreshold: number;
}

export interface PdpImage {
  id: string;
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
  isPlaceholder: boolean;
}

export interface PdpReview {
  id: string;
  rating: number;
  title: string;
  body: string;
  authorName: string;
  verifiedPurchase: boolean;
  createdAt: Date;
}

export interface ProductDetail {
  id: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  description: string;
  isFeatured: boolean;
  isBestseller: boolean;
  isDemo: boolean;
  tags: string[];
  specifications: ProductSpecification[];
  externalLinks: ExternalBuyLink[];
  minPricePaise: number;
  maxMrpPaise: number;
  seoTitle: string | null;
  seoDescription: string | null;
  ratingAvg: string;
  ratingCount: number;
  category: {
    id: string;
    name: string;
    slug: string;
    parent: { name: string; slug: string } | null;
  };
  seller: {
    id: string;
    slug: string;
    businessName: string;
    description: string | null;
    verification: "unverified" | "verified" | "rejected";
    isDemo: boolean;
    profileImageUrl: string | null;
    localityName: string | null;
    localitySlug: string | null;
  };
  originLocality: {
    id: string;
    name: string;
    slug: string;
    note: string | null;
  } | null;
  variants: PdpVariant[];
  images: PdpImage[];
  reviews: PdpReview[];
  relatedProducts: ProductCardItem[];
}

export type ProductDetailLookupResult =
  | { status: "found"; product: ProductDetail }
  | { status: "redirect"; slug: string }
  | { status: "not_found" };

export async function getProductDetailBySlug(
  slug: string,
): Promise<ProductDetailLookupResult> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products", `product:${slug}`, "reviews", "sellers");

  const [row] = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      shortDescription: products.shortDescription,
      description: products.description,
      isFeatured: products.isFeatured,
      isBestseller: products.isBestseller,
      isDemo: products.isDemo,
      tags: products.tags,
      specifications: products.specifications,
      externalLinks: products.externalLinks,
      minPricePaise: products.minPricePaise,
      maxMrpPaise: products.maxMrpPaise,
      seoTitle: products.seoTitle,
      seoDescription: products.seoDescription,
      ratingAvg: products.ratingAvg,
      ratingCount: products.ratingCount,
      originLocalityId: products.originLocalityId,
      originNote: products.originNote,
      categoryId: categories.id,
      categoryName: categories.name,
      categorySlug: categories.slug,
      categoryParentId: categories.parentId,
      sellerId: sellers.id,
      sellerSlug: sellers.slug,
      sellerBusinessName: sellers.businessName,
      sellerDescription: sellers.description,
      sellerVerification: sellers.verification,
      sellerIsDemo: sellers.isDemo,
      sellerProfileImageUrl: sellers.profileImageUrl,
      sellerLocalityId: sellers.localityId,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .innerJoin(sellers, eq(products.sellerId, sellers.id))
    .where(
      and(
        eq(products.slug, slug),
        eq(products.status, "active"),
        isNull(products.archivedAt),
        eq(sellers.status, "active"),
        eq(categories.isActive, true),
      ),
    )
    .limit(1);

  if (!row) {
    const [redir] = await db
      .select({ entityId: slugRedirects.entityId })
      .from(slugRedirects)
      .where(
        and(
          eq(slugRedirects.entityType, "product"),
          eq(slugRedirects.oldSlug, slug),
        ),
      )
      .limit(1);

    if (redir) {
      const [target] = await db
        .select({ slug: products.slug })
        .from(products)
        .innerJoin(sellers, eq(products.sellerId, sellers.id))
        .where(
          and(
            eq(products.id, redir.entityId),
            eq(products.status, "active"),
            isNull(products.archivedAt),
            eq(sellers.status, "active"),
          ),
        )
        .limit(1);

      if (target) {
        return { status: "redirect", slug: target.slug };
      }
    }

    return { status: "not_found" };
  }

  const [
    parentCatRows,
    originLocalityRows,
    sellerLocalityRows,
    variantRows,
    imageRows,
    reviewRows,
    relatedProducts,
    approvedCountResult,
  ] = await Promise.all([
    row.categoryParentId
      ? db
          .select({ name: categories.name, slug: categories.slug })
          .from(categories)
          .where(
            and(
              eq(categories.id, row.categoryParentId),
              eq(categories.isActive, true),
            ),
          )
          .limit(1)
      : Promise.resolve([]),
    row.originLocalityId
      ? db
          .select({
            id: localities.id,
            name: localities.name,
            slug: localities.slug,
          })
          .from(localities)
          .where(
            and(
              eq(localities.id, row.originLocalityId),
              eq(localities.isActive, true),
            ),
          )
          .limit(1)
      : Promise.resolve([]),
    row.sellerLocalityId
      ? db
          .select({ name: localities.name, slug: localities.slug })
          .from(localities)
          .where(
            and(
              eq(localities.id, row.sellerLocalityId),
              eq(localities.isActive, true),
            ),
          )
          .limit(1)
      : Promise.resolve([]),
    db
      .select({
        id: productVariants.id,
        sku: productVariants.sku,
        name: productVariants.name,
        optionValues: productVariants.optionValues,
        mrpPaise: productVariants.mrpPaise,
        pricePaise: productVariants.pricePaise,
        weightGrams: productVariants.weightGrams,
        lengthMm: productVariants.lengthMm,
        widthMm: productVariants.widthMm,
        heightMm: productVariants.heightMm,
        isDefault: productVariants.isDefault,
        onHand: inventory.onHand,
        reserved: inventory.reserved,
        lowStockThreshold: inventory.lowStockThreshold,
      })
      .from(productVariants)
      .leftJoin(inventory, eq(productVariants.id, inventory.variantId))
      .where(
        and(
          eq(productVariants.productId, row.id),
          eq(productVariants.isActive, true),
        ),
      )
      .orderBy(desc(productVariants.isDefault), asc(productVariants.sortOrder)),
    db
      .select({
        id: productImages.id,
        url: productImages.url,
        alt: productImages.alt,
        width: productImages.width,
        height: productImages.height,
        isPlaceholder: productImages.isPlaceholder,
      })
      .from(productImages)
      .where(eq(productImages.productId, row.id))
      .orderBy(asc(productImages.sortOrder)),
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        title: reviews.title,
        body: reviews.body,
        orderItemId: reviews.orderItemId,
        createdAt: reviews.createdAt,
        authorName: user.name,
      })
      .from(reviews)
      .innerJoin(user, eq(reviews.userId, user.id))
      .where(
        and(eq(reviews.productId, row.id), eq(reviews.status, "approved")),
      )
      .orderBy(desc(reviews.createdAt))
      .limit(20),
    db
      .select({ id: products.id })
      .from(products)
      .innerJoin(sellers, eq(products.sellerId, sellers.id))
      .where(
        and(
          eq(products.categoryId, row.categoryId),
          ne(products.id, row.id),
          eq(products.status, "active"),
          isNull(products.archivedAt),
          eq(sellers.status, "active"),
        ),
      )
      .orderBy(desc(products.isFeatured), desc(products.soldCount), desc(products.createdAt))
      .limit(4)
      .then((relatedIdRows) =>
        hydrateProductCards(relatedIdRows.map((r) => r.id)),
      ),
    db
      .select({
        count: sql<number>`count(*)::int`,
        avg: sql<string>`coalesce(round(avg(${reviews.rating})::numeric, 1)::text, '0.0')`,
      })
      .from(reviews)
      .where(and(eq(reviews.productId, row.id), eq(reviews.status, "approved"))),
  ]);

  const originLoc = originLocalityRows[0] ?? null;
  const sellerLoc = sellerLocalityRows[0] ?? null;
  const parentCat = parentCatRows[0] ?? null;

  const variants: PdpVariant[] = variantRows.map((v) => ({
    id: v.id,
    sku: v.sku,
    name: v.name,
    optionValues: v.optionValues ?? {},
    mrpPaise: v.mrpPaise,
    pricePaise: v.pricePaise,
    weightGrams: v.weightGrams,
    lengthMm: v.lengthMm,
    widthMm: v.widthMm,
    heightMm: v.heightMm,
    isDefault: v.isDefault,
    availableStock: Math.max(0, (v.onHand ?? 0) - (v.reserved ?? 0)),
    lowStockThreshold: v.lowStockThreshold ?? 5,
  }));

  const realCount = approvedCountResult[0]?.count ?? 0;
  const realAvg = approvedCountResult[0]?.avg ?? "0.0";

  return {
    status: "found",
    product: {
      id: row.id,
      slug: row.slug,
      name: row.name,
      shortDescription: row.shortDescription,
      description: row.description,
      isFeatured: row.isFeatured,
      isBestseller: row.isBestseller,
      isDemo: row.isDemo,
      tags: row.tags ?? [],
      specifications: row.specifications ?? [],
      externalLinks: row.externalLinks ?? [],
      minPricePaise: row.minPricePaise,
      maxMrpPaise: row.maxMrpPaise,
      seoTitle: row.seoTitle,
      seoDescription: row.seoDescription,
      ratingAvg: realCount > 0 ? realAvg : row.ratingAvg,
      ratingCount: realCount,
      category: {
        id: row.categoryId,
        name: row.categoryName,
        slug: row.categorySlug,
        parent: parentCat,
      },
      seller: {
        id: row.sellerId,
        slug: row.sellerSlug,
        businessName: row.sellerBusinessName,
        description: row.sellerDescription,
        verification: row.sellerVerification,
        isDemo: row.sellerIsDemo,
        profileImageUrl: row.sellerProfileImageUrl,
        localityName: sellerLoc?.name ?? null,
        localitySlug: sellerLoc?.slug ?? null,
      },
      originLocality: originLoc
        ? {
            id: originLoc.id,
            name: originLoc.name,
            slug: originLoc.slug,
            note: row.originNote,
          }
        : null,
      variants,
      images: imageRows,
      reviews: reviewRows.map((r) => ({
        id: r.id,
        rating: r.rating,
        title: r.title,
        body: r.body,
        authorName: r.authorName,
        verifiedPurchase: Boolean(r.orderItemId),
        createdAt: r.createdAt,
      })),
      relatedProducts,
    },
  };
}

/**
 * Returns active product slugs for ISR / static shell generation.
 */
export async function listActiveProductSlugs(
  limit = 100,
): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");

  const rows = await db
    .select({ slug: products.slug })
    .from(products)
    .innerJoin(sellers, eq(products.sellerId, sellers.id))
    .where(
      and(
        eq(products.status, "active"),
        isNull(products.archivedAt),
        eq(sellers.status, "active"),
      ),
    )
    .orderBy(desc(products.isFeatured), desc(products.soldCount), desc(products.createdAt))
    .limit(limit);

  return rows.map((r) => r.slug);
}

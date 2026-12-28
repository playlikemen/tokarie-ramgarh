import "server-only";
import { and, asc, desc, eq, gte, inArray, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { type CatalogFilters, type CatalogSort } from "@/lib/catalog-filters";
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

export interface CatalogFacetOption {
  slug: string;
  name: string;
  count: number;
}

export interface ProductListingResult {
  items: ProductCardItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  facets: {
    categories: CatalogFacetOption[];
    sellers: CatalogFacetOption[];
    localities: CatalogFacetOption[];
  };
  usedTrigramFallback: boolean;
}

export async function getCategoriesWithCounts(): Promise<CategorySummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("categories", "products");

  const [catRows, countRows] = await Promise.all([
    db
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
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db
      .select({
        categoryId: products.categoryId,
        cnt: sql<number>`count(*)::int`,
      })
      .from(products)
      .where(and(eq(products.status, "active"), isNull(products.archivedAt)))
      .groupBy(products.categoryId),
  ]);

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

export async function getCategoryBySlug(
  slug: string,
): Promise<CategorySummary | null> {
  const tree = await getCategoriesWithCounts();
  for (const root of tree) {
    if (root.slug === slug) return root;
    const child = root.children.find((c) => c.slug === slug);
    if (child) return child;
  }
  return null;
}

export async function hydrateProductCards(
  productIds: string[],
): Promise<ProductCardItem[]> {
  if (productIds.length === 0) return [];

  const [rows, imageRows, stockRows] = await Promise.all([
    db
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
      ),
    db
      .select({
        productId: productImages.productId,
        url: productImages.url,
        alt: productImages.alt,
        isPlaceholder: productImages.isPlaceholder,
        sortOrder: productImages.sortOrder,
      })
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(asc(productImages.sortOrder)),
    db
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
      .orderBy(asc(productVariants.sortOrder)),
  ]);

  if (rows.length === 0) return [];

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

async function listActiveProductIds(opts: {
  featured?: boolean;
  bestseller?: boolean;
  verifiedSeller?: boolean;
  order: "newest" | "popular";
  limit: number;
}): Promise<string[]> {
  const conditions = [
    eq(products.status, "active"),
    isNull(products.archivedAt),
    eq(sellers.status, "active"),
  ];
  if (opts.featured) conditions.push(eq(products.isFeatured, true));
  if (opts.bestseller) conditions.push(eq(products.isBestseller, true));
  if (opts.verifiedSeller) {
    conditions.push(eq(sellers.verification, "verified"));
  }

  const rows = await db
    .select({ id: products.id })
    .from(products)
    .innerJoin(sellers, eq(products.sellerId, sellers.id))
    .where(and(...conditions))
    .orderBy(
      ...(opts.order === "popular"
        ? [desc(products.soldCount), desc(products.createdAt)]
        : opts.verifiedSeller
          ? [desc(products.isFeatured), desc(products.createdAt)]
          : [desc(products.createdAt)]),
    )
    .limit(opts.limit);

  return rows.map((r) => r.id);
}

function pickCards(
  ids: string[],
  byId: Map<string, ProductCardItem>,
): ProductCardItem[] {
  return ids
    .map((id) => byId.get(id))
    .filter((item): item is ProductCardItem => Boolean(item));
}

export interface HomepageProductShelves {
  featured: ProductCardItem[];
  bestsellers: ProductCardItem[];
  newest: ProductCardItem[];
  verifiedSellerProducts: ProductCardItem[];
}

/**
 * Homepage shelves share one product-card hydration so a cold Workers render
 * stays under the Free-plan outbound subrequest cap.
 */
export async function listHomepageProductShelves(
  limit = 8,
  verifiedLimit = 4,
): Promise<HomepageProductShelves> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", "homepage", "sellers");

  const [featuredIds, bestsellerIds, newestIds, verifiedIds] = await Promise.all(
    [
      listActiveProductIds({ featured: true, order: "newest", limit }),
      listActiveProductIds({ bestseller: true, order: "popular", limit }),
      listActiveProductIds({ order: "newest", limit }),
      listActiveProductIds({
        verifiedSeller: true,
        order: "newest",
        limit: verifiedLimit,
      }),
    ],
  );

  const unionIds = [
    ...new Set([
      ...featuredIds,
      ...bestsellerIds,
      ...newestIds,
      ...verifiedIds,
    ]),
  ];
  const cards = await hydrateProductCards(unionIds);
  const byId = new Map(cards.map((card) => [card.id, card]));

  return {
    featured: pickCards(featuredIds, byId),
    bestsellers: pickCards(bestsellerIds, byId),
    newest: pickCards(newestIds, byId),
    verifiedSellerProducts: pickCards(verifiedIds, byId),
  };
}

export async function hydrateCuratedProductCards(
  productIds: string[],
): Promise<ProductCardItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", "homepage");

  return hydrateProductCards(productIds);
}

export async function listFeaturedProducts(
  limit = 8,
): Promise<ProductCardItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", "homepage");

  return hydrateProductCards(
    await listActiveProductIds({ featured: true, order: "newest", limit }),
  );
}

export async function listBestsellerProducts(
  limit = 8,
): Promise<ProductCardItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", "homepage");

  return hydrateProductCards(
    await listActiveProductIds({ bestseller: true, order: "popular", limit }),
  );
}

export async function listNewestProducts(
  limit = 8,
): Promise<ProductCardItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", "homepage");

  return hydrateProductCards(
    await listActiveProductIds({ order: "newest", limit }),
  );
}

export async function listProductsByVerifiedSellers(
  limit = 8,
): Promise<ProductCardItem[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products", "sellers", "homepage");

  return hydrateProductCards(
    await listActiveProductIds({
      verifiedSeller: true,
      order: "newest",
      limit,
    }),
  );
}

const IN_STOCK_EXISTS_SQL = sql<boolean>`EXISTS (
  SELECT 1
  FROM product_variants pv
  INNER JOIN inventory inv ON inv.variant_id = pv.id
  WHERE pv.product_id = ${products.id}
    AND pv.is_active = true
    AND (inv.on_hand - inv.reserved) > 0
)`;

async function resolveCategoryFilterIds(
  categorySlug?: string,
  subSlug?: string,
): Promise<string[] | null> {
  if (!categorySlug && !subSlug) return null;

  if (subSlug) {
    const [sub] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(and(eq(categories.slug, subSlug), eq(categories.isActive, true)))
      .limit(1);
    return sub ? [sub.id] : [];
  }

  if (categorySlug) {
    const [cat] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(eq(categories.slug, categorySlug), eq(categories.isActive, true)),
      )
      .limit(1);
    if (!cat) return [];

    const childRows = await db
      .select({ id: categories.id })
      .from(categories)
      .where(and(eq(categories.parentId, cat.id), eq(categories.isActive, true)));

    return [cat.id, ...childRows.map((c) => c.id)];
  }

  return null;
}

function buildFilterConditions(
  filters: Partial<CatalogFilters>,
  categoryIds: string[] | null,
  queryMode: "none" | "fts" | "trigram",
): SQL[] {
  const conditions: SQL[] = [
    eq(products.status, "active"),
    isNull(products.archivedAt),
    eq(sellers.status, "active"),
    eq(categories.isActive, true),
  ];

  if (categoryIds !== null) {
    if (categoryIds.length === 0) {
      conditions.push(sql`false`);
    } else {
      conditions.push(inArray(products.categoryId, categoryIds));
    }
  }

  if (filters.min !== undefined) {
    conditions.push(gte(products.minPricePaise, filters.min * 100));
  }

  if (filters.max !== undefined) {
    conditions.push(lte(products.minPricePaise, filters.max * 100));
  }

  if (filters.inStock) {
    conditions.push(IN_STOCK_EXISTS_SQL);
  }

  if (filters.seller) {
    conditions.push(eq(sellers.slug, filters.seller));
  }

  if (filters.rating !== undefined) {
    conditions.push(gte(products.ratingAvg, String(filters.rating)));
  }

  if (filters.discount !== undefined) {
    conditions.push(
      sql`${products.maxMrpPaise} > ${products.minPricePaise} AND ((${products.maxMrpPaise} - ${products.minPricePaise}) * 100 / NULLIF(${products.maxMrpPaise}, 0)) >= ${filters.discount}`,
    );
  }

  if (filters.locality) {
    const locSlug = filters.locality;
    conditions.push(
      sql`(
        EXISTS (
          SELECT 1 FROM localities lo
          WHERE lo.id = ${products.originLocalityId}
            AND lo.slug = ${locSlug}
            AND lo.is_active = true
        )
        OR EXISTS (
          SELECT 1 FROM localities ls
          WHERE ls.id = ${sellers.localityId}
            AND ls.slug = ${locSlug}
            AND ls.is_active = true
        )
      )`,
    );
  }

  const q = filters.q?.trim();
  if (q && queryMode === "fts") {
    const likePattern = `%${q}%`;
    const ftsOrMatch = or(
      sql`${products.searchVector} @@ plainto_tsquery('simple', unaccent(${q}))`,
      sql`unaccent(${categories.name}) ILIKE unaccent(${likePattern})`,
      sql`unaccent(${sellers.businessName}) ILIKE unaccent(${likePattern})`,
    );
    if (ftsOrMatch) {
      conditions.push(ftsOrMatch);
    }
  } else if (q && queryMode === "trigram") {
    const likePattern = `%${q}%`;
    const trgmOrMatch = or(
      sql`similarity(unaccent(${products.name}), unaccent(${q})) > 0.2`,
      sql`unaccent(${products.name}) ILIKE unaccent(${likePattern})`,
      sql`unaccent(${categories.name}) ILIKE unaccent(${likePattern})`,
      sql`unaccent(${sellers.businessName}) ILIKE unaccent(${likePattern})`,
    );
    if (trgmOrMatch) {
      conditions.push(trgmOrMatch);
    }
  }

  return conditions;
}

function buildOrderClause(sort: CatalogSort, q?: string): SQL[] {
  const inStockOrder = sql`CASE WHEN ${IN_STOCK_EXISTS_SQL} THEN 0 ELSE 1 END ASC`;

  switch (sort) {
    case "price_asc":
      return [asc(products.minPricePaise), desc(products.createdAt)];
    case "price_desc":
      return [desc(products.minPricePaise), desc(products.createdAt)];
    case "popular":
      return [
        inStockOrder,
        desc(products.soldCount),
        desc(products.isFeatured),
        desc(products.createdAt),
      ];
    case "relevance": {
      if (q && q.trim() !== "") {
        const cleanQ = q.trim();
        const ftsRank = sql`ts_rank_cd(${products.searchVector}, plainto_tsquery('simple', unaccent(${cleanQ}))) DESC`;
        const trgmSim = sql`similarity(unaccent(${products.name}), unaccent(${cleanQ})) DESC`;
        const exactNameBoost = sql`CASE WHEN lower(${products.name}) LIKE lower(${`%${cleanQ}%`}) THEN 0 ELSE 1 END ASC`;
        return [
          inStockOrder,
          exactNameBoost,
          ftsRank,
          trgmSim,
          desc(products.soldCount),
          desc(products.createdAt),
        ];
      }
      return [
        inStockOrder,
        desc(products.isFeatured),
        desc(products.soldCount),
        desc(products.createdAt),
      ];
    }
    case "newest":
    default:
      return [desc(products.createdAt)];
  }
}

export async function listProducts(
  filters: CatalogFilters,
  opts?: { pageSize?: number; categoryIds?: string[] },
): Promise<ProductListingResult> {
  const pageSize = opts?.pageSize ?? 24;
  const page = Math.max(1, filters.page || 1);
  const offset = (page - 1) * pageSize;
  const q = filters.q?.trim();

  const categoryIds =
    opts?.categoryIds ??
    (await resolveCategoryFilterIds(filters.category, filters.sub));

  const orderBy = buildOrderClause(filters.sort, q);

  const countMatches = async (conditions: SQL[]) => {
    const [{ cnt }] = await db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .innerJoin(sellers, eq(products.sellerId, sellers.id))
      .where(and(...conditions));
    return cnt;
  };

  const loadPage = (conditions: SQL[]) =>
    Promise.all([
      db
        .select({ id: products.id })
        .from(products)
        .innerJoin(categories, eq(products.categoryId, categories.id))
        .innerJoin(sellers, eq(products.sellerId, sellers.id))
        .where(and(...conditions))
        .orderBy(...orderBy)
        .limit(pageSize)
        .offset(offset)
        .then((idRows) => hydrateProductCards(idRows.map((r) => r.id))),
      db
        .select({
          slug: categories.slug,
          name: categories.name,
          count: sql<number>`count(*)::int`,
        })
        .from(products)
        .innerJoin(categories, eq(products.categoryId, categories.id))
        .innerJoin(sellers, eq(products.sellerId, sellers.id))
        .where(and(...conditions))
        .groupBy(categories.slug, categories.name)
        .orderBy(desc(sql`count(*)`), asc(categories.name)),
      db
        .select({
          slug: sellers.slug,
          name: sellers.businessName,
          count: sql<number>`count(*)::int`,
        })
        .from(products)
        .innerJoin(categories, eq(products.categoryId, categories.id))
        .innerJoin(sellers, eq(products.sellerId, sellers.id))
        .where(and(...conditions))
        .groupBy(sellers.slug, sellers.businessName)
        .orderBy(desc(sql`count(*)`), asc(sellers.businessName)),
    ]);

  const primaryConditions = buildFilterConditions(
    filters,
    categoryIds,
    q ? "fts" : "none",
  );

  // Locality facets ignore the active filters, so they never need a re-run.
  const [primaryTotal, primaryPage, localityFacets] = await Promise.all([
    countMatches(primaryConditions),
    loadPage(primaryConditions),
    db
      .select({
        slug: localities.slug,
        name: localities.name,
        count: sql<number>`count(distinct ${products.id})::int`,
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
      .groupBy(localities.slug, localities.name)
      .having(sql`count(distinct ${products.id}) > 0`)
      .orderBy(desc(sql`count(distinct ${products.id})`), asc(localities.name)),
  ]);

  let total = primaryTotal;
  let [items, catFacets, sellerFacets] = primaryPage;
  let usedTrigramFallback = false;
  if (q && total === 0) {
    const trigramConditions = buildFilterConditions(
      filters,
      categoryIds,
      "trigram",
    );
    const trigramCount = await countMatches(trigramConditions);
    if (trigramCount > 0) {
      total = trigramCount;
      [items, catFacets, sellerFacets] = await loadPage(trigramConditions);
      usedTrigramFallback = true;
    }
  }

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    facets: {
      categories: catFacets,
      sellers: sellerFacets,
      localities: localityFacets,
    },
    usedTrigramFallback,
  };
}

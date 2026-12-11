import "server-only";
import { and, asc, desc, eq, inArray, isNull, ne, or, sql, type SQL } from "drizzle-orm";
import type { StaffContext } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import {
  categories,
  productImages,
  productVariants,
  products,
  sellers,
  slugRedirects,
} from "@/server/db/schema/catalog";
import { localities } from "@/server/db/schema/geo";
import { inventory, inventoryMovements } from "@/server/db/schema/inventory";
import { orderItems } from "@/server/db/schema/orders";
import { AppError } from "@/server/errors";
import { assertCan } from "@/server/rbac/can";
import type {
  AdminProductListFilter,
  BulkProductsInput,
  CreateCategoryInput,
  CreateProductInput,
  ProductVariantInput,
  UpdateCategoryInput,
  UpdateProductInput,
} from "@/server/validators/admin-catalog";
import { audit } from "./audit";

export interface AdminProductListItem {
  id: string;
  name: string;
  slug: string;
  status: "draft" | "active" | "archived";
  categoryId: string;
  categoryName: string;
  sellerId: string;
  sellerName: string;
  minPricePaise: number;
  maxMrpPaise: number;
  isFeatured: boolean;
  isBestseller: boolean;
  isDemo: boolean;
  soldCount: number;
  variantCount: number;
  primarySku: string | null;
  totalAvailable: number;
  hasLowStock: boolean;
  primaryImageUrl: string | null;
  primaryImageAlt: string;
  hasOrders: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminProductListResult {
  rows: AdminProductListItem[];
  total: number;
  page: number;
  pageSize: 20 | 50 | 100;
}

export interface AdminProductDetail {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string;
  categoryId: string;
  sellerId: string;
  status: "draft" | "active" | "archived";
  isFeatured: boolean;
  isBestseller: boolean;
  isDemo: boolean;
  tags: string[];
  originLocalityId: string | null;
  originNote: string | null;
  specifications: Array<{ label: string; value: string }>;
  externalLinks: Array<{ platform: string; url: string }>;
  minPricePaise: number;
  maxMrpPaise: number;
  seoTitle: string | null;
  seoDescription: string | null;
  soldCount: number;
  hasOrders: boolean;
  createdAt: Date;
  updatedAt: Date;
  variants: Array<{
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
    isActive: boolean;
    sortOrder: number;
    onHand: number;
    reserved: number;
    available: number;
    lowStockThreshold: number;
    hasOrders: boolean;
  }>;
  images: Array<{
    id: string;
    url: string;
    alt: string;
    width: number | null;
    height: number | null;
    isPlaceholder: boolean;
  }>;
}

export interface AdminCatalogFormOptions {
  categories: Array<{
    id: string;
    parentId: string | null;
    name: string;
    slug: string;
    isActive: boolean;
  }>;
  sellers: Array<{
    id: string;
    businessName: string;
    status: string;
    isDemo: boolean;
  }>;
  localities: Array<{
    id: string;
    name: string;
    type: string;
    isDemo: boolean;
  }>;
}

export interface AdminCategoryNode {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
  directProductCount: number;
  totalProductCount: number;
  children: AdminCategoryNode[];
}

function normalizeVariantsForSave(variants: ProductVariantInput[]): {
  normalized: ProductVariantInput[];
  minPricePaise: number;
  maxMrpPaise: number;
} {
  const activeIndices = variants
    .map((v, idx) => (v.isActive ? idx : -1))
    .filter((idx) => idx >= 0);

  if (activeIndices.length === 0) {
    throw AppError.validation("At least one variant must be active.");
  }

  let defaultIdx = variants.findIndex((v) => v.isDefault && v.isActive);
  if (defaultIdx === -1) {
    defaultIdx = activeIndices[0]!;
  }

  const normalized = variants.map((v, idx) => ({
    ...v,
    sku: v.sku.trim(),
    name: v.name.trim(),
    isDefault: idx === defaultIdx,
  }));

  const pricePool = normalized.filter((v) => v.isActive);
  const minPricePaise = Math.min(...pricePool.map((v) => v.pricePaise));
  const maxMrpPaise = Math.max(...pricePool.map((v) => v.mrpPaise));

  return { normalized, minPricePaise, maxMrpPaise };
}

export async function getAdminCatalogFormOptions(
  ctx: StaffContext,
): Promise<AdminCatalogFormOptions> {
  assertCan(ctx, "products.read");

  const [catRows, sellerRows, locRows] = await Promise.all([
    db
      .select({
        id: categories.id,
        parentId: categories.parentId,
        name: categories.name,
        slug: categories.slug,
        isActive: categories.isActive,
      })
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db
      .select({
        id: sellers.id,
        businessName: sellers.businessName,
        status: sellers.status,
        isDemo: sellers.isDemo,
      })
      .from(sellers)
      .orderBy(asc(sellers.businessName)),
    db
      .select({
        id: localities.id,
        name: localities.name,
        type: localities.type,
        isDemo: localities.isDemo,
      })
      .from(localities)
      .where(eq(localities.isActive, true))
      .orderBy(asc(localities.sortOrder), asc(localities.name)),
  ]);

  return {
    categories: catRows,
    sellers: sellerRows,
    localities: locRows,
  };
}

export async function listAdminProducts(
  ctx: StaffContext,
  filter: AdminProductListFilter,
): Promise<AdminProductListResult> {
  assertCan(ctx, "products.read");

  const conditions: SQL[] = [];

  if (filter.status !== "all") {
    conditions.push(eq(products.status, filter.status));
  }

  if (filter.categoryId) {
    const childCats = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.parentId, filter.categoryId));
    const ids = [filter.categoryId, ...childCats.map((c) => c.id)];
    conditions.push(inArray(products.categoryId, ids));
  }

  if (filter.sellerId) {
    conditions.push(eq(products.sellerId, filter.sellerId));
  }

  if (filter.featured === "yes") {
    conditions.push(eq(products.isFeatured, true));
  } else if (filter.featured === "no") {
    conditions.push(eq(products.isFeatured, false));
  }

  if (filter.bestseller === "yes") {
    conditions.push(eq(products.isBestseller, true));
  } else if (filter.bestseller === "no") {
    conditions.push(eq(products.isBestseller, false));
  }

  if (filter.demo === "yes") {
    conditions.push(eq(products.isDemo, true));
  } else if (filter.demo === "no") {
    conditions.push(eq(products.isDemo, false));
  }

  if (filter.stockState === "out_of_stock") {
    conditions.push(sql`NOT EXISTS (
      SELECT 1 FROM product_variants pv
      INNER JOIN inventory inv ON inv.variant_id = pv.id
      WHERE pv.product_id = ${products.id}
        AND pv.is_active = true
        AND (inv.on_hand - inv.reserved) > 0
    )`);
  } else if (filter.stockState === "low_stock") {
    conditions.push(sql`EXISTS (
      SELECT 1 FROM product_variants pv
      INNER JOIN inventory inv ON inv.variant_id = pv.id
      WHERE pv.product_id = ${products.id}
        AND pv.is_active = true
        AND (inv.on_hand - inv.reserved) > 0
        AND (inv.on_hand - inv.reserved) <= inv.low_stock_threshold
    )`);
  } else if (filter.stockState === "in_stock") {
    conditions.push(sql`EXISTS (
      SELECT 1 FROM product_variants pv
      INNER JOIN inventory inv ON inv.variant_id = pv.id
      WHERE pv.product_id = ${products.id}
        AND pv.is_active = true
        AND (inv.on_hand - inv.reserved) > 0
    )`);
  }

  const q = filter.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    const matchClause = or(
      sql`${products.name} ILIKE ${pattern}`,
      sql`${products.slug} ILIKE ${pattern}`,
      sql`array_to_string(${products.tags}, ' ') ILIKE ${pattern}`,
      sql`EXISTS (
        SELECT 1 FROM product_variants pv
        WHERE pv.product_id = ${products.id}
          AND pv.sku ILIKE ${pattern}
      )`,
    );
    if (matchClause) {
      conditions.push(matchClause);
    }
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [{ cnt: total }] = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(products)
    .where(whereClause);

  const stockSumExpr = sql<number>`coalesce((
    SELECT sum(greatest(0, inv.on_hand - inv.reserved))::int
    FROM product_variants pv
    INNER JOIN inventory inv ON inv.variant_id = pv.id
    WHERE pv.product_id = ${products.id} AND pv.is_active = true
  ), 0)`;

  const dirFn = filter.sortDir === "asc" ? asc : desc;
  const orderBy: SQL[] = (() => {
    switch (filter.sort) {
      case "name":
        return [dirFn(products.name), desc(products.createdAt)];
      case "price":
        return [dirFn(products.minPricePaise), desc(products.createdAt)];
      case "stock":
        return [dirFn(stockSumExpr), asc(products.name)];
      case "sold_count":
        return [dirFn(products.soldCount), desc(products.createdAt)];
      case "updated_at":
        return [dirFn(products.updatedAt), desc(products.createdAt)];
      case "created_at":
      default:
        return [dirFn(products.createdAt)];
    }
  })();

  const offset = (filter.page - 1) * filter.pageSize;

  const prodRows = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      status: products.status,
      categoryId: products.categoryId,
      categoryName: categories.name,
      sellerId: products.sellerId,
      sellerName: sellers.businessName,
      minPricePaise: products.minPricePaise,
      maxMrpPaise: products.maxMrpPaise,
      isFeatured: products.isFeatured,
      isBestseller: products.isBestseller,
      isDemo: products.isDemo,
      soldCount: products.soldCount,
      createdAt: products.createdAt,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .innerJoin(sellers, eq(products.sellerId, sellers.id))
    .where(whereClause)
    .orderBy(...orderBy)
    .limit(filter.pageSize)
    .offset(offset);

  if (prodRows.length === 0) {
    return {
      rows: [],
      total,
      page: filter.page,
      pageSize: filter.pageSize,
    };
  }

  const productIds = prodRows.map((p) => p.id);

  const [variantRows, imageRows, orderedProductRows] = await Promise.all([
    db
      .select({
        productId: productVariants.productId,
        sku: productVariants.sku,
        isDefault: productVariants.isDefault,
        isActive: productVariants.isActive,
        onHand: inventory.onHand,
        reserved: inventory.reserved,
        lowStockThreshold: inventory.lowStockThreshold,
      })
      .from(productVariants)
      .leftJoin(inventory, eq(productVariants.id, inventory.variantId))
      .where(inArray(productVariants.productId, productIds))
      .orderBy(desc(productVariants.isDefault), asc(productVariants.sortOrder)),
    db
      .select({
        productId: productImages.productId,
        url: productImages.url,
        alt: productImages.alt,
      })
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(asc(productImages.sortOrder)),
    db
      .select({
        productId: orderItems.productId,
      })
      .from(orderItems)
      .where(inArray(orderItems.productId, productIds))
      .groupBy(orderItems.productId),
  ]);

  const variantStatsByProduct = new Map<
    string,
    {
      count: number;
      primarySku: string | null;
      totalAvailable: number;
      hasLowStock: boolean;
    }
  >();

  for (const v of variantRows) {
    const cur = variantStatsByProduct.get(v.productId) ?? {
      count: 0,
      primarySku: null,
      totalAvailable: 0,
      hasLowStock: false,
    };
    cur.count += 1;
    if (!cur.primarySku || v.isDefault) {
      cur.primarySku = v.sku;
    }
    if (v.isActive) {
      const avail = Math.max(0, (v.onHand ?? 0) - (v.reserved ?? 0));
      cur.totalAvailable += avail;
      const threshold = v.lowStockThreshold ?? 5;
      if (avail > 0 && avail <= threshold) {
        cur.hasLowStock = true;
      }
    }
    variantStatsByProduct.set(v.productId, cur);
  }

  const imageByProduct = new Map<string, { url: string; alt: string }>();
  for (const img of imageRows) {
    if (!imageByProduct.has(img.productId)) {
      imageByProduct.set(img.productId, { url: img.url, alt: img.alt });
    }
  }

  const orderedSet = new Set(orderedProductRows.map((r) => r.productId));

  return {
    rows: prodRows.map((p) => {
      const vStats = variantStatsByProduct.get(p.id);
      const img = imageByProduct.get(p.id);
      return {
        ...p,
        variantCount: vStats?.count ?? 0,
        primarySku: vStats?.primarySku ?? null,
        totalAvailable: vStats?.totalAvailable ?? 0,
        hasLowStock: vStats?.hasLowStock ?? false,
        primaryImageUrl: img?.url ?? null,
        primaryImageAlt: img?.alt ?? p.name,
        hasOrders: orderedSet.has(p.id),
      };
    }),
    total,
    page: filter.page,
    pageSize: filter.pageSize,
  };
}

export async function getAdminProductById(
  ctx: StaffContext,
  id: string,
): Promise<AdminProductDetail | null> {
  assertCan(ctx, "products.read");

  const [prod] = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      shortDescription: products.shortDescription,
      description: products.description,
      categoryId: products.categoryId,
      sellerId: products.sellerId,
      status: products.status,
      isFeatured: products.isFeatured,
      isBestseller: products.isBestseller,
      isDemo: products.isDemo,
      tags: products.tags,
      originLocalityId: products.originLocalityId,
      originNote: products.originNote,
      specifications: products.specifications,
      externalLinks: products.externalLinks,
      minPricePaise: products.minPricePaise,
      maxMrpPaise: products.maxMrpPaise,
      seoTitle: products.seoTitle,
      seoDescription: products.seoDescription,
      soldCount: products.soldCount,
      createdAt: products.createdAt,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .where(eq(products.id, id))
    .limit(1);

  if (!prod) return null;

  const [variantRows, imageRows, orderItemRows] = await Promise.all([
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
        isActive: productVariants.isActive,
        sortOrder: productVariants.sortOrder,
        onHand: inventory.onHand,
        reserved: inventory.reserved,
        lowStockThreshold: inventory.lowStockThreshold,
      })
      .from(productVariants)
      .leftJoin(inventory, eq(productVariants.id, inventory.variantId))
      .where(eq(productVariants.productId, id))
      .orderBy(asc(productVariants.sortOrder), asc(productVariants.createdAt)),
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
      .where(eq(productImages.productId, id))
      .orderBy(asc(productImages.sortOrder)),
    db
      .select({ variantId: orderItems.variantId })
      .from(orderItems)
      .where(eq(orderItems.productId, id))
      .groupBy(orderItems.variantId),
  ]);

  const orderedVariantSet = new Set(orderItemRows.map((o) => o.variantId));

  return {
    ...prod,
    tags: prod.tags ?? [],
    specifications: prod.specifications ?? [],
    externalLinks: prod.externalLinks ?? [],
    hasOrders: orderedVariantSet.size > 0,
    variants: variantRows.map((v) => {
      const onHand = v.onHand ?? 0;
      const reserved = v.reserved ?? 0;
      return {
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
        isActive: v.isActive,
        sortOrder: v.sortOrder,
        onHand,
        reserved,
        available: Math.max(0, onHand - reserved),
        lowStockThreshold: v.lowStockThreshold ?? 5,
        hasOrders: orderedVariantSet.has(v.id),
      };
    }),
    images: imageRows,
  };
}

export async function createProduct(
  ctx: StaffContext,
  input: CreateProductInput,
): Promise<{ id: string; slug: string }> {
  assertCan(ctx, "products.write");

  const { normalized, minPricePaise, maxMrpPaise } = normalizeVariantsForSave(
    input.variants,
  );

  return db.transaction(async (tx) => {
    const [cat] = await tx
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, input.categoryId))
      .limit(1);
    if (!cat) {
      throw AppError.validation("Selected category does not exist.", {
        categoryId: ["Selected category does not exist."],
      });
    }

    const [seller] = await tx
      .select({ id: sellers.id })
      .from(sellers)
      .where(eq(sellers.id, input.sellerId))
      .limit(1);
    if (!seller) {
      throw AppError.validation("Selected seller does not exist.", {
        sellerId: ["Selected seller does not exist."],
      });
    }

    if (input.originLocalityId) {
      const [loc] = await tx
        .select({ id: localities.id })
        .from(localities)
        .where(eq(localities.id, input.originLocalityId))
        .limit(1);
      if (!loc) {
        throw AppError.validation("Selected origin locality does not exist.", {
          originLocalityId: ["Selected locality does not exist."],
        });
      }
    }

    const [dupSlug] = await tx
      .select({ id: products.id })
      .from(products)
      .where(eq(products.slug, input.slug))
      .limit(1);
    if (dupSlug) {
      throw AppError.conflict("A product with this slug already exists.");
    }

    const skus = normalized.map((v) => v.sku);
    const dupSkus = await tx
      .select({ sku: productVariants.sku })
      .from(productVariants)
      .where(inArray(productVariants.sku, skus));
    if (dupSkus.length > 0) {
      throw AppError.conflict(
        `SKU "${dupSkus[0]!.sku}" is already used by another product.`,
      );
    }

    const now = new Date();
    const [created] = await tx
      .insert(products)
      .values({
        slug: input.slug,
        name: input.name,
        shortDescription: input.shortDescription || null,
        description: input.description,
        categoryId: input.categoryId,
        sellerId: input.sellerId,
        status: input.status,
        isFeatured: input.isFeatured,
        isBestseller: input.isBestseller,
        isDemo: input.isDemo,
        tags: input.tags,
        originLocalityId: input.originLocalityId ?? null,
        originNote: input.originNote || null,
        specifications: input.specifications,
        externalLinks: input.externalLinks ?? [],
        minPricePaise,
        maxMrpPaise,
        seoTitle: input.seoTitle || null,
        seoDescription: input.seoDescription || null,
        publishedAt: input.status === "active" ? now : null,
        archivedAt: input.status === "archived" ? now : null,
      })
      .returning({ id: products.id, slug: products.slug });

    if (!created) {
      throw AppError.internal("Failed to create product.");
    }

    const createdVariantsAudit: Array<{
      id: string;
      sku: string;
      name: string;
      mrpPaise: number;
      pricePaise: number;
      initialOnHand: number;
    }> = [];

    for (let idx = 0; idx < normalized.length; idx += 1) {
      const v = normalized[idx]!;
      const [insertedVariant] = await tx
        .insert(productVariants)
        .values({
          productId: created.id,
          sku: v.sku,
          name: v.name,
          optionValues: v.optionValues,
          mrpPaise: v.mrpPaise,
          pricePaise: v.pricePaise,
          weightGrams: v.weightGrams ?? null,
          lengthMm: v.lengthMm ?? null,
          widthMm: v.widthMm ?? null,
          heightMm: v.heightMm ?? null,
          isDefault: v.isDefault,
          isActive: v.isActive,
          sortOrder: idx,
        })
        .returning({ id: productVariants.id });

      if (!insertedVariant) {
        throw AppError.internal("Failed to create product variant.");
      }

      const initialOnHand = v.initialOnHand ?? 0;
      const threshold = v.lowStockThreshold ?? 5;

      await tx.insert(inventory).values({
        variantId: insertedVariant.id,
        onHand: initialOnHand,
        reserved: 0,
        lowStockThreshold: threshold,
      });

      if (initialOnHand > 0) {
        await tx.insert(inventoryMovements).values({
          variantId: insertedVariant.id,
          deltaOnHand: initialOnHand,
          deltaReserved: 0,
          reason: "initial",
          actorUserId: ctx.user.id,
          note: "Initial stock on product creation",
        });
      }

      createdVariantsAudit.push({
        id: insertedVariant.id,
        sku: v.sku,
        name: v.name,
        mrpPaise: v.mrpPaise,
        pricePaise: v.pricePaise,
        initialOnHand,
      });
    }

    if (input.images.length > 0) {
      await tx.insert(productImages).values(
        input.images.map((img, idx) => ({
          productId: created.id,
          url: img.url,
          alt: img.alt,
          width: img.width ?? null,
          height: img.height ?? null,
          sortOrder: idx,
          isPlaceholder: img.isPlaceholder,
        })),
      );
    }

    await audit(tx, ctx, {
      action: "product.create",
      entityType: "product",
      entityId: created.id,
      before: null,
      after: {
        name: input.name,
        slug: created.slug,
        status: input.status,
        categoryId: input.categoryId,
        sellerId: input.sellerId,
        minPricePaise,
        maxMrpPaise,
        variants: createdVariantsAudit,
      },
    });

    return created;
  });
}

export async function updateProduct(
  ctx: StaffContext,
  input: UpdateProductInput,
): Promise<{ id: string; slug: string; previousSlug: string }> {
  assertCan(ctx, "products.write");

  const { normalized, minPricePaise, maxMrpPaise } = normalizeVariantsForSave(
    input.variants,
  );

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(products)
      .where(eq(products.id, input.id))
      .for("update")
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Product not found.");
    }

    const [cat] = await tx
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, input.categoryId))
      .limit(1);
    if (!cat) {
      throw AppError.validation("Selected category does not exist.", {
        categoryId: ["Selected category does not exist."],
      });
    }

    const [seller] = await tx
      .select({ id: sellers.id })
      .from(sellers)
      .where(eq(sellers.id, input.sellerId))
      .limit(1);
    if (!seller) {
      throw AppError.validation("Selected seller does not exist.", {
        sellerId: ["Selected seller does not exist."],
      });
    }

    if (input.originLocalityId) {
      const [loc] = await tx
        .select({ id: localities.id })
        .from(localities)
        .where(eq(localities.id, input.originLocalityId))
        .limit(1);
      if (!loc) {
        throw AppError.validation("Selected origin locality does not exist.", {
          originLocalityId: ["Selected locality does not exist."],
        });
      }
    }

    if (input.slug !== existing.slug) {
      const [dupSlug] = await tx
        .select({ id: products.id })
        .from(products)
        .where(and(eq(products.slug, input.slug), ne(products.id, existing.id)))
        .limit(1);
      if (dupSlug) {
        throw AppError.conflict("Another product already uses this slug.");
      }

      await tx
        .insert(slugRedirects)
        .values({
          oldSlug: existing.slug,
          entityType: "product",
          entityId: existing.id,
        })
        .onConflictDoUpdate({
          target: [slugRedirects.entityType, slugRedirects.oldSlug],
          set: { entityId: existing.id },
        });

      await tx
        .delete(slugRedirects)
        .where(
          and(
            eq(slugRedirects.entityType, "product"),
            eq(slugRedirects.oldSlug, input.slug),
          ),
        );
    }

    const existingVariants = await tx
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, existing.id))
      .orderBy(asc(productVariants.sortOrder));

    const existingVariantIds = new Set(existingVariants.map((v) => v.id));

    const incomingExistingIds = new Set<string>();
    for (const v of normalized) {
      if (v.id) {
        if (!existingVariantIds.has(v.id)) {
          throw AppError.validation(
            "Variant does not belong to this product.",
          );
        }
        incomingExistingIds.add(v.id);
      }
    }

    const skus = normalized.map((v) => v.sku);
    const conflictingSkus = await tx
      .select({ sku: productVariants.sku, productId: productVariants.productId })
      .from(productVariants)
      .where(
        and(
          inArray(productVariants.sku, skus),
          ne(productVariants.productId, existing.id),
        ),
      );
    if (conflictingSkus.length > 0) {
      throw AppError.conflict(
        `SKU "${conflictingSkus[0]!.sku}" is already assigned to another product.`,
      );
    }

    const removedVariantIds = existingVariants
      .map((v) => v.id)
      .filter((vid) => !incomingExistingIds.has(vid));

    if (removedVariantIds.length > 0) {
      const [orderedVariant] = await tx
        .select({ variantId: orderItems.variantId })
        .from(orderItems)
        .where(inArray(orderItems.variantId, removedVariantIds))
        .limit(1);
      if (orderedVariant) {
        throw AppError.conflict(
          "A removed variant appears in past orders and cannot be deleted. Mark it inactive instead.",
        );
      }
      await tx
        .delete(productVariants)
        .where(inArray(productVariants.id, removedVariantIds));
    }

    const now = new Date();
    const afterVariantsAudit: Array<{
      id: string;
      sku: string;
      name: string;
      mrpPaise: number;
      pricePaise: number;
      isDefault: boolean;
      isActive: boolean;
    }> = [];

    for (let idx = 0; idx < normalized.length; idx += 1) {
      const v = normalized[idx]!;
      if (v.id) {
        await tx
          .update(productVariants)
          .set({
            sku: v.sku,
            name: v.name,
            optionValues: v.optionValues,
            mrpPaise: v.mrpPaise,
            pricePaise: v.pricePaise,
            weightGrams: v.weightGrams ?? null,
            lengthMm: v.lengthMm ?? null,
            widthMm: v.widthMm ?? null,
            heightMm: v.heightMm ?? null,
            isDefault: v.isDefault,
            isActive: v.isActive,
            sortOrder: idx,
            updatedAt: now,
          })
          .where(eq(productVariants.id, v.id));

        afterVariantsAudit.push({
          id: v.id,
          sku: v.sku,
          name: v.name,
          mrpPaise: v.mrpPaise,
          pricePaise: v.pricePaise,
          isDefault: v.isDefault,
          isActive: v.isActive,
        });
      } else {
        const [insertedVariant] = await tx
          .insert(productVariants)
          .values({
            productId: existing.id,
            sku: v.sku,
            name: v.name,
            optionValues: v.optionValues,
            mrpPaise: v.mrpPaise,
            pricePaise: v.pricePaise,
            weightGrams: v.weightGrams ?? null,
            lengthMm: v.lengthMm ?? null,
            widthMm: v.widthMm ?? null,
            heightMm: v.heightMm ?? null,
            isDefault: v.isDefault,
            isActive: v.isActive,
            sortOrder: idx,
          })
          .returning({ id: productVariants.id });

        if (!insertedVariant) {
          throw AppError.internal("Failed to create variant.");
        }

        const initialOnHand = v.initialOnHand ?? 0;
        const threshold = v.lowStockThreshold ?? 5;

        await tx.insert(inventory).values({
          variantId: insertedVariant.id,
          onHand: initialOnHand,
          reserved: 0,
          lowStockThreshold: threshold,
        });

        if (initialOnHand > 0) {
          await tx.insert(inventoryMovements).values({
            variantId: insertedVariant.id,
            deltaOnHand: initialOnHand,
            deltaReserved: 0,
            reason: "initial",
            actorUserId: ctx.user.id,
            note: "Initial stock on variant creation",
          });
        }

        afterVariantsAudit.push({
          id: insertedVariant.id,
          sku: v.sku,
          name: v.name,
          mrpPaise: v.mrpPaise,
          pricePaise: v.pricePaise,
          isDefault: v.isDefault,
          isActive: v.isActive,
        });
      }
    }

    await tx
      .delete(productImages)
      .where(eq(productImages.productId, existing.id));

    if (input.images.length > 0) {
      await tx.insert(productImages).values(
        input.images.map((img, idx) => ({
          productId: existing.id,
          url: img.url,
          alt: img.alt,
          width: img.width ?? null,
          height: img.height ?? null,
          sortOrder: idx,
          isPlaceholder: img.isPlaceholder,
        })),
      );
    }

    const publishedAt =
      input.status === "active"
        ? existing.publishedAt ?? now
        : existing.publishedAt;
    const archivedAt =
      input.status === "archived" ? existing.archivedAt ?? now : null;

    await tx
      .update(products)
      .set({
        slug: input.slug,
        name: input.name,
        shortDescription: input.shortDescription || null,
        description: input.description,
        categoryId: input.categoryId,
        sellerId: input.sellerId,
        status: input.status,
        isFeatured: input.isFeatured,
        isBestseller: input.isBestseller,
        isDemo: input.isDemo,
        tags: input.tags,
        originLocalityId: input.originLocalityId ?? null,
        originNote: input.originNote || null,
        specifications: input.specifications,
        externalLinks: input.externalLinks ?? [],
        minPricePaise,
        maxMrpPaise,
        seoTitle: input.seoTitle || null,
        seoDescription: input.seoDescription || null,
        publishedAt,
        archivedAt,
        updatedAt: now,
      })
      .where(eq(products.id, existing.id));

    await audit(tx, ctx, {
      action: "product.update",
      entityType: "product",
      entityId: existing.id,
      before: {
        name: existing.name,
        slug: existing.slug,
        status: existing.status,
        categoryId: existing.categoryId,
        sellerId: existing.sellerId,
        isFeatured: existing.isFeatured,
        isBestseller: existing.isBestseller,
        minPricePaise: existing.minPricePaise,
        maxMrpPaise: existing.maxMrpPaise,
        variants: existingVariants.map((v) => ({
          id: v.id,
          sku: v.sku,
          name: v.name,
          mrpPaise: v.mrpPaise,
          pricePaise: v.pricePaise,
          isDefault: v.isDefault,
          isActive: v.isActive,
        })),
      },
      after: {
        name: input.name,
        slug: input.slug,
        status: input.status,
        categoryId: input.categoryId,
        sellerId: input.sellerId,
        isFeatured: input.isFeatured,
        isBestseller: input.isBestseller,
        minPricePaise,
        maxMrpPaise,
        variants: afterVariantsAudit,
      },
    });

    return {
      id: existing.id,
      slug: input.slug,
      previousSlug: existing.slug,
    };
  });
}

export async function archiveProduct(
  ctx: StaffContext,
  id: string,
): Promise<{ id: string; slug: string }> {
  assertCan(ctx, "products.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: products.id,
        slug: products.slug,
        name: products.name,
        status: products.status,
        archivedAt: products.archivedAt,
      })
      .from(products)
      .where(eq(products.id, id))
      .for("update")
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Product not found.");
    }

    const now = new Date();
    await tx
      .update(products)
      .set({
        status: "archived",
        archivedAt: existing.archivedAt ?? now,
        updatedAt: now,
      })
      .where(eq(products.id, id));

    await audit(tx, ctx, {
      action: "product.archive",
      entityType: "product",
      entityId: id,
      before: {
        name: existing.name,
        slug: existing.slug,
        status: existing.status,
        archivedAt: existing.archivedAt,
      },
      after: {
        name: existing.name,
        slug: existing.slug,
        status: "archived",
        archivedAt: existing.archivedAt ?? now,
      },
    });

    return { id: existing.id, slug: existing.slug };
  });
}

export async function restoreProduct(
  ctx: StaffContext,
  id: string,
  targetStatus: "draft" | "active" = "draft",
): Promise<{ id: string; slug: string; status: "draft" | "active" }> {
  assertCan(ctx, "products.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: products.id,
        slug: products.slug,
        name: products.name,
        status: products.status,
        archivedAt: products.archivedAt,
        publishedAt: products.publishedAt,
      })
      .from(products)
      .where(eq(products.id, id))
      .for("update")
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Product not found.");
    }

    const now = new Date();
    await tx
      .update(products)
      .set({
        status: targetStatus,
        archivedAt: null,
        publishedAt:
          targetStatus === "active"
            ? existing.publishedAt ?? now
            : existing.publishedAt,
        updatedAt: now,
      })
      .where(eq(products.id, id));

    await audit(tx, ctx, {
      action: "product.restore",
      entityType: "product",
      entityId: id,
      before: {
        status: existing.status,
        archivedAt: existing.archivedAt,
      },
      after: {
        status: targetStatus,
        archivedAt: null,
      },
    });

    return { id: existing.id, slug: existing.slug, status: targetStatus };
  });
}

export async function deleteProduct(
  ctx: StaffContext,
  id: string,
): Promise<{ id: string; slug: string }> {
  assertCan(ctx, "products.delete");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: products.id,
        slug: products.slug,
        name: products.name,
        status: products.status,
      })
      .from(products)
      .where(eq(products.id, id))
      .for("update")
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Product not found.");
    }

    const [ordered] = await tx
      .select({ id: orderItems.id })
      .from(orderItems)
      .where(eq(orderItems.productId, id))
      .limit(1);

    if (ordered) {
      throw AppError.conflict(
        "Products with existing orders can only be archived, never deleted.",
      );
    }

    await tx
      .delete(slugRedirects)
      .where(
        and(
          eq(slugRedirects.entityType, "product"),
          eq(slugRedirects.entityId, id),
        ),
      );

    await tx.delete(products).where(eq(products.id, id));

    await audit(tx, ctx, {
      action: "product.delete",
      entityType: "product",
      entityId: id,
      before: {
        name: existing.name,
        slug: existing.slug,
        status: existing.status,
      },
      after: null,
    });

    return { id: existing.id, slug: existing.slug };
  });
}

export async function bulkUpdateProducts(
  ctx: StaffContext,
  input: BulkProductsInput,
): Promise<{ updatedCount: number; slugs: string[] }> {
  assertCan(ctx, "products.write");

  return db.transaction(async (tx) => {
    if (input.action === "setCategory" && input.categoryId) {
      const [cat] = await tx
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.id, input.categoryId))
        .limit(1);
      if (!cat) {
        throw AppError.validation("Selected category does not exist.");
      }
    }

    const targetRows = await tx
      .select({
        id: products.id,
        slug: products.slug,
        status: products.status,
        isFeatured: products.isFeatured,
        categoryId: products.categoryId,
        publishedAt: products.publishedAt,
        archivedAt: products.archivedAt,
      })
      .from(products)
      .where(inArray(products.id, input.ids));

    if (targetRows.length === 0) {
      return { updatedCount: 0, slugs: [] };
    }

    const now = new Date();
    for (const row of targetRows) {
      let patch: Partial<typeof products.$inferInsert>;
      let afterState: Record<string, unknown>;

      switch (input.action) {
        case "publish":
          patch = {
            status: "active",
            archivedAt: null,
            publishedAt: row.publishedAt ?? now,
            updatedAt: now,
          };
          afterState = { status: "active", archivedAt: null };
          break;
        case "archive":
          patch = {
            status: "archived",
            archivedAt: row.archivedAt ?? now,
            updatedAt: now,
          };
          afterState = { status: "archived" };
          break;
        case "feature":
          patch = { isFeatured: true, updatedAt: now };
          afterState = { isFeatured: true };
          break;
        case "unfeature":
          patch = { isFeatured: false, updatedAt: now };
          afterState = { isFeatured: false };
          break;
        case "setCategory":
          patch = { categoryId: input.categoryId!, updatedAt: now };
          afterState = { categoryId: input.categoryId! };
          break;
      }

      await tx.update(products).set(patch).where(eq(products.id, row.id));

      await audit(tx, ctx, {
        action: `product.bulk.${input.action}`,
        entityType: "product",
        entityId: row.id,
        before: {
          status: row.status,
          isFeatured: row.isFeatured,
          categoryId: row.categoryId,
        },
        after: afterState,
      });
    }

    return {
      updatedCount: targetRows.length,
      slugs: targetRows.map((r) => r.slug),
    };
  });
}

export async function listAdminCategories(
  ctx: StaffContext,
): Promise<AdminCategoryNode[]> {
  assertCan(ctx, "categories.write");

  const [catRows, countRows] = await Promise.all([
    db
      .select({
        id: categories.id,
        parentId: categories.parentId,
        name: categories.name,
        slug: categories.slug,
        description: categories.description,
        imageUrl: categories.imageUrl,
        isActive: categories.isActive,
        sortOrder: categories.sortOrder,
        seoTitle: categories.seoTitle,
        seoDescription: categories.seoDescription,
      })
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db
      .select({
        categoryId: products.categoryId,
        cnt: sql<number>`count(*)::int`,
      })
      .from(products)
      .groupBy(products.categoryId),
  ]);

  const directCounts = new Map(countRows.map((c) => [c.categoryId, c.cnt]));
  const nodeMap = new Map<string, AdminCategoryNode>();

  for (const row of catRows) {
    const direct = directCounts.get(row.id) ?? 0;
    nodeMap.set(row.id, {
      ...row,
      directProductCount: direct,
      totalProductCount: direct,
      children: [],
    });
  }

  const roots: AdminCategoryNode[] = [];
  for (const node of nodeMap.values()) {
    if (node.parentId && nodeMap.has(node.parentId)) {
      nodeMap.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  for (const root of roots) {
    root.totalProductCount += root.children.reduce(
      (sum, child) => sum + child.directProductCount,
      0,
    );
  }

  return roots;
}

export async function createCategory(
  ctx: StaffContext,
  input: CreateCategoryInput,
): Promise<{ id: string; slug: string }> {
  assertCan(ctx, "categories.write");

  return db.transaction(async (tx) => {
    if (input.parentId) {
      const [parent] = await tx
        .select({ id: categories.id, parentId: categories.parentId })
        .from(categories)
        .where(eq(categories.id, input.parentId))
        .limit(1);
      if (!parent) {
        throw AppError.validation("Selected parent category does not exist.");
      }
      if (parent.parentId !== null) {
        throw AppError.validation(
          "Categories support at most two levels (parent and subcategory).",
        );
      }
    }

    const [dupSlug] = await tx
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, input.slug))
      .limit(1);
    if (dupSlug) {
      throw AppError.conflict("A category with this slug already exists.");
    }

    const [created] = await tx
      .insert(categories)
      .values({
        parentId: input.parentId ?? null,
        name: input.name,
        slug: input.slug,
        description: input.description || null,
        imageUrl: input.imageUrl || null,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
        seoTitle: input.seoTitle || null,
        seoDescription: input.seoDescription || null,
      })
      .returning({ id: categories.id, slug: categories.slug });

    if (!created) {
      throw AppError.internal("Failed to create category.");
    }

    await audit(tx, ctx, {
      action: "category.create",
      entityType: "category",
      entityId: created.id,
      before: null,
      after: {
        name: input.name,
        slug: created.slug,
        parentId: input.parentId ?? null,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      },
    });

    return created;
  });
}

export async function updateCategory(
  ctx: StaffContext,
  input: UpdateCategoryInput,
): Promise<{ id: string; slug: string }> {
  assertCan(ctx, "categories.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(categories)
      .where(eq(categories.id, input.id))
      .for("update")
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Category not found.");
    }

    const parentId = input.parentId ?? null;
    if (parentId === existing.id) {
      throw AppError.validation("A category cannot be its own parent.");
    }

    if (parentId) {
      const [hasChild] = await tx
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.parentId, existing.id))
        .limit(1);
      if (hasChild) {
        throw AppError.validation(
          "A parent category that has subcategories cannot become a subcategory.",
        );
      }

      const [parent] = await tx
        .select({ id: categories.id, parentId: categories.parentId })
        .from(categories)
        .where(eq(categories.id, parentId))
        .limit(1);
      if (!parent) {
        throw AppError.validation("Selected parent category does not exist.");
      }
      if (parent.parentId !== null) {
        throw AppError.validation(
          "Categories support at most two levels (parent and subcategory).",
        );
      }
    }

    if (input.slug !== existing.slug) {
      const [dupSlug] = await tx
        .select({ id: categories.id })
        .from(categories)
        .where(
          and(eq(categories.slug, input.slug), ne(categories.id, existing.id)),
        )
        .limit(1);
      if (dupSlug) {
        throw AppError.conflict("Another category already uses this slug.");
      }

      await tx
        .insert(slugRedirects)
        .values({
          oldSlug: existing.slug,
          entityType: "category",
          entityId: existing.id,
        })
        .onConflictDoUpdate({
          target: [slugRedirects.entityType, slugRedirects.oldSlug],
          set: { entityId: existing.id },
        });

      await tx
        .delete(slugRedirects)
        .where(
          and(
            eq(slugRedirects.entityType, "category"),
            eq(slugRedirects.oldSlug, input.slug),
          ),
        );
    }

    const now = new Date();
    await tx
      .update(categories)
      .set({
        parentId,
        name: input.name,
        slug: input.slug,
        description: input.description || null,
        imageUrl: input.imageUrl || null,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
        seoTitle: input.seoTitle || null,
        seoDescription: input.seoDescription || null,
        updatedAt: now,
      })
      .where(eq(categories.id, existing.id));

    await audit(tx, ctx, {
      action: "category.update",
      entityType: "category",
      entityId: existing.id,
      before: {
        name: existing.name,
        slug: existing.slug,
        parentId: existing.parentId,
        isActive: existing.isActive,
        sortOrder: existing.sortOrder,
      },
      after: {
        name: input.name,
        slug: input.slug,
        parentId,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      },
    });

    return { id: existing.id, slug: input.slug };
  });
}

export async function toggleCategoryActive(
  ctx: StaffContext,
  id: string,
  isActive: boolean,
): Promise<{ id: string; isActive: boolean }> {
  assertCan(ctx, "categories.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: categories.id,
        name: categories.name,
        isActive: categories.isActive,
      })
      .from(categories)
      .where(eq(categories.id, id))
      .for("update")
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Category not found.");
    }

    await tx
      .update(categories)
      .set({ isActive, updatedAt: new Date() })
      .where(eq(categories.id, id));

    await audit(tx, ctx, {
      action: "category.toggle_active",
      entityType: "category",
      entityId: id,
      before: { isActive: existing.isActive },
      after: { isActive },
    });

    return { id, isActive };
  });
}

export async function reorderCategory(
  ctx: StaffContext,
  id: string,
  direction: "up" | "down",
): Promise<{ updated: boolean }> {
  assertCan(ctx, "categories.write");

  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({
        id: categories.id,
        parentId: categories.parentId,
        sortOrder: categories.sortOrder,
      })
      .from(categories)
      .where(eq(categories.id, id))
      .limit(1);

    if (!target) {
      throw AppError.notFound("Category not found.");
    }

    const siblings = await tx
      .select({
        id: categories.id,
        sortOrder: categories.sortOrder,
      })
      .from(categories)
      .where(
        target.parentId
          ? eq(categories.parentId, target.parentId)
          : isNull(categories.parentId),
      )
      .orderBy(asc(categories.sortOrder), asc(categories.name), asc(categories.id));

    const idx = siblings.findIndex((s) => s.id === id);
    if (idx === -1) return { updated: false };

    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= siblings.length) {
      return { updated: false };
    }

    const reordered = [...siblings];
    const tmp = reordered[idx]!;
    reordered[idx] = reordered[swapIdx]!;
    reordered[swapIdx] = tmp;

    const now = new Date();
    for (let i = 0; i < reordered.length; i += 1) {
      const sibling = reordered[i]!;
      const nextSort = i + 1;
      if (sibling.sortOrder !== nextSort || sibling.id === id || sibling.id === reordered[idx]!.id) {
        await tx
          .update(categories)
          .set({ sortOrder: nextSort, updatedAt: now })
          .where(eq(categories.id, sibling.id));
      }
    }

    await audit(tx, ctx, {
      action: "category.reorder",
      entityType: "category",
      entityId: id,
      before: { sortOrder: target.sortOrder, index: idx },
      after: { sortOrder: swapIdx + 1, index: swapIdx, direction },
    });

    return { updated: true };
  });
}

export async function deleteCategory(
  ctx: StaffContext,
  id: string,
): Promise<{ id: string }> {
  assertCan(ctx, "categories.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
      })
      .from(categories)
      .where(eq(categories.id, id))
      .for("update")
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Category not found.");
    }

    const [childRow] = await tx
      .select({ cnt: sql<number>`count(*)::int` })
      .from(categories)
      .where(eq(categories.parentId, id));
    if ((childRow?.cnt ?? 0) > 0) {
      throw AppError.conflict(
        `Cannot delete "${existing.name}" because it still has ${childRow!.cnt} subcategory(ies). Delete or move them first.`,
      );
    }

    const [prodRow] = await tx
      .select({ cnt: sql<number>`count(*)::int` })
      .from(products)
      .where(eq(products.categoryId, id));
    if ((prodRow?.cnt ?? 0) > 0) {
      throw AppError.conflict(
        `Cannot delete "${existing.name}" because ${prodRow!.cnt} product(s) are assigned to it. Reassign those products first.`,
      );
    }

    await tx
      .delete(slugRedirects)
      .where(
        and(
          eq(slugRedirects.entityType, "category"),
          eq(slugRedirects.entityId, id),
        ),
      );

    await tx.delete(categories).where(eq(categories.id, id));

    await audit(tx, ctx, {
      action: "category.delete",
      entityType: "category",
      entityId: id,
      before: { name: existing.name, slug: existing.slug },
      after: null,
    });

    return { id };
  });
}

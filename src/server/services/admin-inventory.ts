import "server-only";
import { and, asc, desc, eq, isNull, ne, or, sql, type SQL } from "drizzle-orm";
import type { StaffContext } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { user } from "@/server/db/schema/auth";
import { productVariants, products } from "@/server/db/schema/catalog";
import { inventory, inventoryMovements } from "@/server/db/schema/inventory";
import { orders } from "@/server/db/schema/orders";
import { AppError } from "@/server/errors";
import { assertCan } from "@/server/rbac/can";
import type {
  AdjustInventoryInput,
  AdminInventoryFilter,
} from "@/server/validators/admin-inventory";
import { audit } from "./audit";

export interface AdminInventoryRow {
  id: string; // variantId (satisfies DataTable { id: string } contract)
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  productStatus: "draft" | "active" | "archived";
  variantName: string;
  sku: string;
  variantActive: boolean;
  onHand: number;
  reserved: number;
  available: number;
  lowStockThreshold: number;
  stockState: "in_stock" | "low_stock" | "out_of_stock";
  updatedAt: Date;
}

export interface AdminInventoryListResult {
  rows: AdminInventoryRow[];
  total: number;
  page: number;
  pageSize: 20 | 50 | 100;
  summary: {
    totalVariants: number;
    lowStockCount: number;
    outOfStockCount: number;
  };
}

export interface VariantInventoryMovementItem {
  id: string;
  variantId: string;
  deltaOnHand: number;
  deltaReserved: number;
  reason: string;
  orderId: string | null;
  orderNumber: string | null;
  actorUserId: string | null;
  actorName: string | null;
  note: string | null;
  createdAt: Date;
}

export async function listAdminInventory(
  ctx: StaffContext,
  filter: AdminInventoryFilter,
): Promise<AdminInventoryListResult> {
  assertCan(ctx, "inventory.read");

  const baseConditions: SQL[] = [
    ne(products.status, "archived"),
    isNull(products.archivedAt),
  ];

  const availableExpr = sql<number>`(${inventory.onHand} - ${inventory.reserved})`;

  const filteredConditions: SQL[] = [...baseConditions];

  if (filter.status === "out") {
    filteredConditions.push(sql`${availableExpr} <= 0`);
  } else if (filter.status === "low") {
    filteredConditions.push(
      sql`${availableExpr} > 0 AND ${availableExpr} <= ${inventory.lowStockThreshold}`,
    );
  } else if (filter.status === "in_stock") {
    filteredConditions.push(sql`${availableExpr} > ${inventory.lowStockThreshold}`);
  }

  const q = filter.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    const qClause = or(
      sql`${productVariants.sku} ILIKE ${pattern}`,
      sql`${products.name} ILIKE ${pattern}`,
      sql`${productVariants.name} ILIKE ${pattern}`,
    );
    if (qClause) {
      filteredConditions.push(qClause);
    }
  }

  const [summaryRows, countRows] = await Promise.all([
    db
      .select({
        totalVariants: sql<number>`count(*)::int`,
        lowStockCount: sql<number>`count(*) filter (where ${availableExpr} > 0 and ${availableExpr} <= ${inventory.lowStockThreshold})::int`,
        outOfStockCount: sql<number>`count(*) filter (where ${availableExpr} <= 0)::int`,
      })
      .from(inventory)
      .innerJoin(productVariants, eq(inventory.variantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(and(...baseConditions)),
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(inventory)
      .innerJoin(productVariants, eq(inventory.variantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(and(...filteredConditions)),
  ]);

  const total = countRows[0]?.cnt ?? 0;

  const dirFn = filter.sortDir === "desc" ? desc : asc;
  const orderBy: SQL[] = (() => {
    switch (filter.sort) {
      case "on_hand":
        return [dirFn(inventory.onHand), asc(productVariants.sku)];
      case "reserved":
        return [dirFn(inventory.reserved), asc(productVariants.sku)];
      case "sku":
        return [dirFn(productVariants.sku)];
      case "product":
        return [dirFn(products.name), asc(productVariants.sortOrder)];
      case "updated_at":
        return [dirFn(inventory.updatedAt)];
      case "available":
      default:
        return [dirFn(availableExpr), asc(products.name)];
    }
  })();

  const offset = (filter.page - 1) * filter.pageSize;

  const rows = await db
    .select({
      variantId: inventory.variantId,
      productId: products.id,
      productSlug: products.slug,
      productName: products.name,
      productStatus: products.status,
      variantName: productVariants.name,
      sku: productVariants.sku,
      variantActive: productVariants.isActive,
      onHand: inventory.onHand,
      reserved: inventory.reserved,
      lowStockThreshold: inventory.lowStockThreshold,
      updatedAt: inventory.updatedAt,
    })
    .from(inventory)
    .innerJoin(productVariants, eq(inventory.variantId, productVariants.id))
    .innerJoin(products, eq(productVariants.productId, products.id))
    .where(and(...filteredConditions))
    .orderBy(...orderBy)
    .limit(filter.pageSize)
    .offset(offset);

  return {
    rows: rows.map((r) => {
      const available = Math.max(0, r.onHand - r.reserved);
      const stockState: AdminInventoryRow["stockState"] =
        available <= 0
          ? "out_of_stock"
          : available <= r.lowStockThreshold
            ? "low_stock"
            : "in_stock";
      return {
        id: r.variantId,
        ...r,
        available,
        stockState,
      };
    }),
    total,
    page: filter.page,
    pageSize: filter.pageSize,
    summary: {
      totalVariants: summaryRows[0]?.totalVariants ?? 0,
      lowStockCount: summaryRows[0]?.lowStockCount ?? 0,
      outOfStockCount: summaryRows[0]?.outOfStockCount ?? 0,
    },
  };
}

export async function adjustInventory(
  ctx: StaffContext,
  input: AdjustInventoryInput,
): Promise<{
  variantId: string;
  productSlug: string;
  onHand: number;
  reserved: number;
  available: number;
  lowStockThreshold: number;
  deltaOnHand: number;
}> {
  assertCan(ctx, "inventory.adjust");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        variantId: inventory.variantId,
        onHand: inventory.onHand,
        reserved: inventory.reserved,
        lowStockThreshold: inventory.lowStockThreshold,
        sku: productVariants.sku,
        productId: productVariants.productId,
        productSlug: products.slug,
      })
      .from(inventory)
      .innerJoin(productVariants, eq(inventory.variantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(inventory.variantId, input.variantId))
      .for("update", { of: inventory })
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Variant inventory record not found.");
    }

    const updatedRows =
      input.mode === "set"
        ? await tx
            .update(inventory)
            .set({
              onHand: input.amount,
              ...(input.lowStockThreshold !== undefined
                ? { lowStockThreshold: input.lowStockThreshold }
                : {}),
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(inventory.variantId, input.variantId),
                sql`${input.amount} >= ${inventory.reserved}`,
              ),
            )
            .returning()
        : await tx
            .update(inventory)
            .set({
              onHand: sql`${inventory.onHand} + ${input.amount}`,
              ...(input.lowStockThreshold !== undefined
                ? { lowStockThreshold: input.lowStockThreshold }
                : {}),
              updatedAt: new Date(),
            })
            .where(
              and(
                eq(inventory.variantId, input.variantId),
                sql`(${inventory.onHand} + ${input.amount}) >= ${inventory.reserved}`,
                sql`(${inventory.onHand} + ${input.amount}) >= 0`,
              ),
            )
            .returning();

    const updated = updatedRows[0];
    if (!updated) {
      throw AppError.validation(
        "Cannot set stock below reserved quantity",
      );
    }

    const deltaOnHand = updated.onHand - existing.onHand;

    await tx.insert(inventoryMovements).values({
      variantId: input.variantId,
      deltaOnHand,
      deltaReserved: 0,
      reason: input.reason,
      orderId: null,
      actorUserId: ctx.user.id,
      note: input.note,
    });

    await audit(tx, ctx, {
      action: "inventory.adjust",
      entityType: "inventory",
      entityId: input.variantId,
      before: {
        sku: existing.sku,
        productId: existing.productId,
        onHand: existing.onHand,
        reserved: existing.reserved,
        available: existing.onHand - existing.reserved,
        lowStockThreshold: existing.lowStockThreshold,
      },
      after: {
        sku: existing.sku,
        productId: existing.productId,
        onHand: updated.onHand,
        reserved: updated.reserved,
        available: updated.onHand - updated.reserved,
        lowStockThreshold: updated.lowStockThreshold,
        reason: input.reason,
        note: input.note,
      },
    });

    return {
      variantId: updated.variantId,
      productSlug: existing.productSlug,
      onHand: updated.onHand,
      reserved: updated.reserved,
      available: Math.max(0, updated.onHand - updated.reserved),
      lowStockThreshold: updated.lowStockThreshold,
      deltaOnHand,
    };
  });
}

export async function getVariantInventoryMovements(
  ctx: StaffContext,
  variantId: string,
  limit = 30,
): Promise<VariantInventoryMovementItem[]> {
  assertCan(ctx, "inventory.read");

  const rows = await db
    .select({
      id: inventoryMovements.id,
      variantId: inventoryMovements.variantId,
      deltaOnHand: inventoryMovements.deltaOnHand,
      deltaReserved: inventoryMovements.deltaReserved,
      reason: inventoryMovements.reason,
      orderId: inventoryMovements.orderId,
      orderNumber: orders.orderNumber,
      actorUserId: inventoryMovements.actorUserId,
      actorName: user.name,
      note: inventoryMovements.note,
      createdAt: inventoryMovements.createdAt,
    })
    .from(inventoryMovements)
    .leftJoin(orders, eq(inventoryMovements.orderId, orders.id))
    .leftJoin(user, eq(inventoryMovements.actorUserId, user.id))
    .where(eq(inventoryMovements.variantId, variantId))
    .orderBy(desc(inventoryMovements.createdAt))
    .limit(limit);

  return rows;
}

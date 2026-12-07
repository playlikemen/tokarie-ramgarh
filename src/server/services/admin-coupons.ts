import "server-only";
import { and, asc, desc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import type { StaffContext } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { categories, products } from "@/server/db/schema/catalog";
import { coupons } from "@/server/db/schema/coupons";
import { couponRedemptions, orders } from "@/server/db/schema/orders";
import { AppError } from "@/server/errors";
import { assertCan } from "@/server/rbac/can";
import { audit } from "@/server/services/audit";
import type {
  CreateCouponInput,
  DeleteCouponInput,
  ToggleCouponActiveInput,
  UpdateCouponInput,
} from "@/server/validators/admin-coupons";

export interface AdminCouponListItem {
  id: string;
  code: string;
  description: string | null;
  type: "percentage" | "fixed";
  value: number;
  minOrderPaise: number;
  maxDiscountPaise: number | null;
  startsAt: Date | null;
  endsAt: Date | null;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  firstOrderOnly: boolean;
  scope: "all" | "products" | "categories";
  productIds: string[];
  categoryIds: string[];
  isActive: boolean;
  timesUsed: number;
  redemptionCount: number;
  totalDiscountGivenPaise: number;
  lastRedeemedAt: Date | null;
  createdAt: Date;
}

export async function listAdminCoupons(ctx: StaffContext) {
  assertCan(ctx, "coupons.write");

  const couponRows = await db
    .select({
      id: coupons.id,
      code: coupons.code,
      description: coupons.description,
      type: coupons.type,
      value: coupons.value,
      minOrderPaise: coupons.minOrderPaise,
      maxDiscountPaise: coupons.maxDiscountPaise,
      startsAt: coupons.startsAt,
      endsAt: coupons.endsAt,
      usageLimit: coupons.usageLimit,
      perCustomerLimit: coupons.perCustomerLimit,
      firstOrderOnly: coupons.firstOrderOnly,
      scope: coupons.scope,
      productIds: coupons.productIds,
      categoryIds: coupons.categoryIds,
      isActive: coupons.isActive,
      timesUsed: coupons.timesUsed,
      createdAt: coupons.createdAt,
      redemptionCount: sql<number>`count(${couponRedemptions.id})::int`,
      totalDiscountGivenPaise: sql<number>`coalesce(sum(${couponRedemptions.discountPaise}), 0)::int`,
      lastRedeemedAt: sql<Date | null>`max(${couponRedemptions.createdAt})`,
    })
    .from(coupons)
    .leftJoin(couponRedemptions, eq(couponRedemptions.couponId, coupons.id))
    .groupBy(coupons.id)
    .orderBy(desc(coupons.createdAt));

  const productOptions = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      status: products.status,
    })
    .from(products)
    .where(isNull(products.archivedAt))
    .orderBy(asc(products.name));

  const categoryOptions = await db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      isActive: categories.isActive,
    })
    .from(categories)
    .orderBy(asc(categories.sortOrder), asc(categories.name));

  return {
    coupons: couponRows.map((c) => ({
      ...c,
      lastRedeemedAt: c.lastRedeemedAt ? new Date(c.lastRedeemedAt) : null,
    })) as AdminCouponListItem[],
    productOptions,
    categoryOptions,
  };
}

async function validateScopeTargets(
  scope: "all" | "products" | "categories",
  productIds: string[],
  categoryIds: string[],
) {
  if (scope === "products" && productIds.length > 0) {
    const found = await db
      .select({ id: products.id })
      .from(products)
      .where(inArray(products.id, productIds));
    if (found.length !== new Set(productIds).size) {
      throw AppError.validation("One or more selected products do not exist.", {
        productIds: ["Selected products contain an invalid ID."],
      });
    }
  }
  if (scope === "categories" && categoryIds.length > 0) {
    const found = await db
      .select({ id: categories.id })
      .from(categories)
      .where(inArray(categories.id, categoryIds));
    if (found.length !== new Set(categoryIds).size) {
      throw AppError.validation(
        "One or more selected categories do not exist.",
        { categoryIds: ["Selected categories contain an invalid ID."] },
      );
    }
  }
}

function normalizeScopeIds(input: {
  scope: "all" | "products" | "categories";
  productIds: string[];
  categoryIds: string[];
}) {
  return {
    productIds:
      input.scope === "products" ? Array.from(new Set(input.productIds)) : [],
    categoryIds:
      input.scope === "categories" ? Array.from(new Set(input.categoryIds)) : [],
  };
}

export async function createAdminCoupon(
  ctx: StaffContext,
  input: CreateCouponInput,
) {
  assertCan(ctx, "coupons.write");

  await validateScopeTargets(input.scope, input.productIds, input.categoryIds);
  const normalizedIds = normalizeScopeIds(input);

  return db.transaction(async (tx) => {
    const [dup] = await tx
      .select({ id: coupons.id })
      .from(coupons)
      .where(eq(coupons.code, input.code))
      .limit(1);

    if (dup) {
      throw AppError.conflict(`Coupon code "${input.code}" already exists.`);
    }

    const [created] = await tx
      .insert(coupons)
      .values({
        code: input.code,
        description: input.description ?? null,
        type: input.type,
        value: input.value,
        minOrderPaise: input.minOrderPaise,
        maxDiscountPaise: input.maxDiscountPaise ?? null,
        startsAt: input.startsAt ? new Date(input.startsAt) : null,
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
        usageLimit: input.usageLimit ?? null,
        perCustomerLimit: input.perCustomerLimit ?? null,
        firstOrderOnly: input.firstOrderOnly,
        scope: input.scope,
        productIds: normalizedIds.productIds,
        categoryIds: normalizedIds.categoryIds,
        isActive: input.isActive,
      })
      .returning();

    if (!created) {
      throw new Error("Failed to create coupon.");
    }

    await audit(tx, ctx, {
      action: "coupon.created",
      entityType: "coupon",
      entityId: created.id,
      after: {
        code: created.code,
        type: created.type,
        value: created.value,
        scope: created.scope,
        isActive: created.isActive,
      },
    });

    return created;
  });
}

export async function updateAdminCoupon(
  ctx: StaffContext,
  input: UpdateCouponInput,
) {
  assertCan(ctx, "coupons.write");

  await validateScopeTargets(input.scope, input.productIds, input.categoryIds);
  const normalizedIds = normalizeScopeIds(input);

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(coupons)
      .where(eq(coupons.id, input.id))
      .for("update")
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Coupon not found.");
    }

    const [dup] = await tx
      .select({ id: coupons.id })
      .from(coupons)
      .where(and(eq(coupons.code, input.code), ne(coupons.id, input.id)))
      .limit(1);

    if (dup) {
      throw AppError.conflict(`Coupon code "${input.code}" already exists.`);
    }

    const [updated] = await tx
      .update(coupons)
      .set({
        code: input.code,
        description: input.description ?? null,
        type: input.type,
        value: input.value,
        minOrderPaise: input.minOrderPaise,
        maxDiscountPaise: input.maxDiscountPaise ?? null,
        startsAt: input.startsAt ? new Date(input.startsAt) : null,
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
        usageLimit: input.usageLimit ?? null,
        perCustomerLimit: input.perCustomerLimit ?? null,
        firstOrderOnly: input.firstOrderOnly,
        scope: input.scope,
        productIds: normalizedIds.productIds,
        categoryIds: normalizedIds.categoryIds,
        isActive: input.isActive,
        updatedAt: new Date(),
      })
      .where(eq(coupons.id, input.id))
      .returning();

    await audit(tx, ctx, {
      action: "coupon.updated",
      entityType: "coupon",
      entityId: input.id,
      before: {
        code: existing.code,
        type: existing.type,
        value: existing.value,
        minOrderPaise: existing.minOrderPaise,
        maxDiscountPaise: existing.maxDiscountPaise,
        scope: existing.scope,
        isActive: existing.isActive,
      },
      after: {
        code: input.code,
        type: input.type,
        value: input.value,
        minOrderPaise: input.minOrderPaise,
        maxDiscountPaise: input.maxDiscountPaise ?? null,
        scope: input.scope,
        isActive: input.isActive,
      },
    });

    return updated!;
  });
}

export async function toggleAdminCouponActive(
  ctx: StaffContext,
  input: ToggleCouponActiveInput,
) {
  assertCan(ctx, "coupons.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(coupons)
      .where(eq(coupons.id, input.id))
      .for("update")
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Coupon not found.");
    }

    await tx
      .update(coupons)
      .set({ isActive: input.isActive, updatedAt: new Date() })
      .where(eq(coupons.id, existing.id));

    await audit(tx, ctx, {
      action: input.isActive ? "coupon.activated" : "coupon.deactivated",
      entityType: "coupon",
      entityId: existing.id,
      before: { isActive: existing.isActive },
      after: { isActive: input.isActive },
    });

    return { id: existing.id, isActive: input.isActive };
  });
}

export async function deleteAdminCoupon(
  ctx: StaffContext,
  input: DeleteCouponInput,
) {
  assertCan(ctx, "coupons.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(coupons)
      .where(eq(coupons.id, input.id))
      .for("update")
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Coupon not found.");
    }

    const [redemption] = await tx
      .select({ id: couponRedemptions.id })
      .from(couponRedemptions)
      .where(eq(couponRedemptions.couponId, existing.id))
      .limit(1);

    const [usedOrder] = await tx
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.couponId, existing.id))
      .limit(1);

    if (existing.timesUsed > 0 || redemption || usedOrder) {
      throw AppError.conflict(
        "Coupons that have been redeemed by orders cannot be deleted. Deactivate the coupon instead.",
      );
    }

    await tx.delete(coupons).where(eq(coupons.id, existing.id));

    await audit(tx, ctx, {
      action: "coupon.deleted",
      entityType: "coupon",
      entityId: existing.id,
      before: {
        code: existing.code,
        type: existing.type,
        value: existing.value,
      },
    });

    return { id: existing.id, deleted: true };
  });
}

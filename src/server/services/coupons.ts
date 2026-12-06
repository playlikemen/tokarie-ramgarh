import "server-only";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db, type DbOrTx } from "@/server/db/client";
import { coupons } from "@/server/db/schema/coupons";
import { couponRedemptions, orders } from "@/server/db/schema/orders";

export type CouponErrorCode =
  | "COUPON_NOT_FOUND"
  | "COUPON_INACTIVE"
  | "COUPON_NOT_STARTED"
  | "COUPON_EXPIRED"
  | "COUPON_USAGE_LIMIT"
  | "COUPON_CUSTOMER_LIMIT"
  | "COUPON_FIRST_ORDER_ONLY"
  | "COUPON_MIN_ORDER"
  | "COUPON_NOT_APPLICABLE";

export interface CouponCandidateLine {
  variantId: string;
  productId: string;
  categoryId: string;
  parentCategoryId: string | null;
  lineSubtotalPaise: number;
}

export type CouponEvaluationResult =
  | {
      valid: true;
      couponId: string;
      code: string;
      description: string | null;
      discountPaise: number;
      lineDiscounts: Map<string, number>;
    }
  | {
      valid: false;
      code: string;
      errorCode: CouponErrorCode;
      message: string;
    };

function allocateDiscountProportionally(
  eligibleLines: CouponCandidateLine[],
  eligibleSubtotal: number,
  totalDiscount: number,
): Map<string, number> {
  const allocations = new Map<string, number>();
  if (totalDiscount <= 0 || eligibleSubtotal <= 0 || eligibleLines.length === 0) {
    return allocations;
  }

  let allocatedSum = 0;
  let largestLine = eligibleLines[0]!;

  for (const line of eligibleLines) {
    if (
      line.lineSubtotalPaise > largestLine.lineSubtotalPaise ||
      (line.lineSubtotalPaise === largestLine.lineSubtotalPaise &&
        line.variantId < largestLine.variantId)
    ) {
      largestLine = line;
    }

    const share = Math.floor(
      (totalDiscount * line.lineSubtotalPaise) / eligibleSubtotal,
    );
    allocations.set(line.variantId, share);
    allocatedSum += share;
  }

  const remainder = totalDiscount - allocatedSum;
  if (remainder > 0) {
    allocations.set(
      largestLine.variantId,
      (allocations.get(largestLine.variantId) ?? 0) + remainder,
    );
  }

  return allocations;
}

export async function evaluateCoupon(
  params: {
    code: string;
    userId?: string | null;
    lines: CouponCandidateLine[];
    now?: Date;
  },
  dbOrTx: DbOrTx = db,
): Promise<CouponEvaluationResult> {
  const normalizedCode = params.code.trim().toUpperCase();
  const now = params.now ?? new Date();

  const [coupon] = await dbOrTx
    .select()
    .from(coupons)
    .where(eq(coupons.code, normalizedCode))
    .limit(1);

  if (!coupon) {
    return {
      valid: false,
      code: normalizedCode,
      errorCode: "COUPON_NOT_FOUND",
      message: `Coupon "${normalizedCode}" does not exist.`,
    };
  }

  if (!coupon.isActive) {
    return {
      valid: false,
      code: coupon.code,
      errorCode: "COUPON_INACTIVE",
      message: `Coupon "${coupon.code}" is not active.`,
    };
  }

  if (coupon.startsAt && now < coupon.startsAt) {
    return {
      valid: false,
      code: coupon.code,
      errorCode: "COUPON_NOT_STARTED",
      message: `Coupon "${coupon.code}" is not valid yet.`,
    };
  }

  if (coupon.endsAt && now > coupon.endsAt) {
    return {
      valid: false,
      code: coupon.code,
      errorCode: "COUPON_EXPIRED",
      message: `Coupon "${coupon.code}" has expired.`,
    };
  }

  if (coupon.usageLimit !== null && coupon.timesUsed >= coupon.usageLimit) {
    return {
      valid: false,
      code: coupon.code,
      errorCode: "COUPON_USAGE_LIMIT",
      message: `Coupon "${coupon.code}" has reached its maximum usage limit.`,
    };
  }

  if (params.userId) {
    if (coupon.perCustomerLimit !== null) {
      const [custCount] = await dbOrTx
        .select({ count: sql<number>`count(*)::int` })
        .from(couponRedemptions)
        .where(
          and(
            eq(couponRedemptions.couponId, coupon.id),
            eq(couponRedemptions.userId, params.userId),
          ),
        );
      if ((custCount?.count ?? 0) >= coupon.perCustomerLimit) {
        return {
          valid: false,
          code: coupon.code,
          errorCode: "COUPON_CUSTOMER_LIMIT",
          message: `You have already used coupon "${coupon.code}".`,
        };
      }
    }

    if (coupon.firstOrderOnly) {
      const [priorOrder] = await dbOrTx
        .select({ id: orders.id })
        .from(orders)
        .where(
          and(
            eq(orders.userId, params.userId),
            ne(orders.status, "cancelled"),
          ),
        )
        .limit(1);
      if (priorOrder) {
        return {
          valid: false,
          code: coupon.code,
          errorCode: "COUPON_FIRST_ORDER_ONLY",
          message: `Coupon "${coupon.code}" is valid on your first order only.`,
        };
      }
    }
  }

  let eligibleLines: CouponCandidateLine[];
  if (coupon.scope === "products") {
    const allowed = new Set(coupon.productIds ?? []);
    eligibleLines = params.lines.filter((l) => allowed.has(l.productId));
  } else if (coupon.scope === "categories") {
    const allowed = new Set(coupon.categoryIds ?? []);
    eligibleLines = params.lines.filter(
      (l) =>
        allowed.has(l.categoryId) ||
        (l.parentCategoryId !== null && allowed.has(l.parentCategoryId)),
    );
  } else {
    eligibleLines = params.lines;
  }

  if (eligibleLines.length === 0) {
    return {
      valid: false,
      code: coupon.code,
      errorCode: "COUPON_NOT_APPLICABLE",
      message: `Coupon "${coupon.code}" does not apply to items in your cart.`,
    };
  }

  const eligibleSubtotal = eligibleLines.reduce(
    (sum, line) => sum + line.lineSubtotalPaise,
    0,
  );

  if (eligibleSubtotal < coupon.minOrderPaise) {
    return {
      valid: false,
      code: coupon.code,
      errorCode: "COUPON_MIN_ORDER",
      message: `Minimum eligible order of ₹${(coupon.minOrderPaise / 100).toFixed(0)} required for "${coupon.code}".`,
    };
  }

  let discountPaise =
    coupon.type === "percentage"
      ? Math.floor((eligibleSubtotal * coupon.value) / 100)
      : coupon.value;

  if (coupon.maxDiscountPaise !== null) {
    discountPaise = Math.min(discountPaise, coupon.maxDiscountPaise);
  }
  discountPaise = Math.max(0, Math.min(discountPaise, eligibleSubtotal));

  const lineDiscounts = allocateDiscountProportionally(
    eligibleLines,
    eligibleSubtotal,
    discountPaise,
  );

  return {
    valid: true,
    couponId: coupon.id,
    code: coupon.code,
    description: coupon.description,
    discountPaise,
    lineDiscounts,
  };
}

/**
 * Releases any coupon redemption attached to an order and decrements coupon.times_used atomically.
 */
export async function releaseOrderCouponRedemption(
  orderId: string,
  dbOrTx: DbOrTx,
): Promise<void> {
  const deleted = await dbOrTx
    .delete(couponRedemptions)
    .where(eq(couponRedemptions.orderId, orderId))
    .returning({ couponId: couponRedemptions.couponId });

  if (deleted.length === 0) return;

  const couponIds = deleted.map((d) => d.couponId);
  await dbOrTx
    .update(coupons)
    .set({
      timesUsed: sql`greatest(0, ${coupons.timesUsed} - 1)`,
      updatedAt: new Date(),
    })
    .where(inArray(coupons.id, couponIds));
}

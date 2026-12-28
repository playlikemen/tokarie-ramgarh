import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { env } from "@/env";
import { db, type DbOrTx } from "@/server/db/client";
import {
  categories,
  productImages,
  productVariants,
  products,
  sellers,
} from "@/server/db/schema/catalog";
import { deliveryZones } from "@/server/db/schema/geo";
import { inventory } from "@/server/db/schema/inventory";
import { KNOWN_RAMGARH_AREAS } from "@/lib/ramgarh-pincodes";
import { type CouponErrorCode, evaluateCoupon } from "./coupons";
import { getDeliverySettings } from "./settings";

export type QuoteIssueCode =
  | "OUT_OF_STOCK"
  | "QTY_REDUCED"
  | "PRICE_CHANGED"
  | "INACTIVE"
  | "NOT_SERVICEABLE"
  | "COD_UNAVAILABLE"
  | "COUPON_INVALID"
  | "TOTAL_CHANGED";

export interface QuoteIssue {
  code: QuoteIssueCode;
  variantId?: string;
  productName?: string;
  message: string;
  blocking: boolean;
}

export interface QuoteInputLine {
  variantId: string;
  quantity: number;
  expectedPricePaise?: number;
}

export interface QuoteLine {
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  variantName: string;
  sku: string;
  sellerId: string;
  sellerName: string;
  categoryId: string;
  parentCategoryId: string | null;
  imageUrl: string | null;
  unitPricePaise: number;
  unitMrpPaise: number;
  requestedQuantity: number;
  quantity: number;
  availableStock: number;
  lineSubtotalPaise: number;
  lineDiscountPaise: number;
  lineTotalPaise: number;
}

export interface QuoteResult {
  lines: QuoteLine[];
  itemsSubtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  freeShippingThresholdPaise: number;
  totalPaise: number;
  coupon: {
    id: string;
    code: string;
    description: string | null;
    discountPaise: number;
  } | null;
  couponError: CouponErrorCode | null;
  couponErrorMessage: string | null;
  pincodeChecked: string | null;
  serviceable: boolean | null;
  codEligible: boolean;
  codMaxOrderPaise: number;
  etaMinDays: number | null;
  etaMaxDays: number | null;
  issues: QuoteIssue[];
  hasBlockingIssues: boolean;
}

export async function quote(
  input: {
    lines: QuoteInputLine[];
    couponCode?: string | null;
    pincode?: string | null;
    userId?: string | null;
  },
  dbOrTx: DbOrTx = db,
): Promise<QuoteResult> {
  const settings = await getDeliverySettings(dbOrTx);
  const issues: QuoteIssue[] = [];

  const cleanInputs = input.lines.filter((l) => l.quantity > 0);
  const variantIds = Array.from(new Set(cleanInputs.map((l) => l.variantId)));

  const quotedLines: QuoteLine[] = [];

  if (variantIds.length > 0) {
    const rows = await dbOrTx
      .select({
        variantId: productVariants.id,
        sku: productVariants.sku,
        variantName: productVariants.name,
        pricePaise: productVariants.pricePaise,
        mrpPaise: productVariants.mrpPaise,
        variantActive: productVariants.isActive,
        productId: products.id,
        productSlug: products.slug,
        productName: products.name,
        productStatus: products.status,
        productArchivedAt: products.archivedAt,
        sellerId: sellers.id,
        sellerName: sellers.businessName,
        sellerStatus: sellers.status,
        categoryId: categories.id,
        parentCategoryId: categories.parentId,
        categoryActive: categories.isActive,
        onHand: inventory.onHand,
        reserved: inventory.reserved,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .innerJoin(sellers, eq(products.sellerId, sellers.id))
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .leftJoin(inventory, eq(productVariants.id, inventory.variantId))
      .where(inArray(productVariants.id, variantIds));

    const productIds = Array.from(new Set(rows.map((r) => r.productId)));
    const imageMap = new Map<string, string>();
    if (productIds.length > 0) {
      const images = await dbOrTx
        .select({
          productId: productImages.productId,
          url: productImages.url,
          sortOrder: productImages.sortOrder,
        })
        .from(productImages)
        .where(inArray(productImages.productId, productIds))
        .orderBy(asc(productImages.sortOrder));
      for (const img of images) {
        if (!imageMap.has(img.productId)) {
          imageMap.set(img.productId, img.url);
        }
      }
    }

    const rowMap = new Map(rows.map((r) => [r.variantId, r]));

    for (const reqLine of cleanInputs) {
      const row = rowMap.get(reqLine.variantId);
      if (
        !row ||
        !row.variantActive ||
        row.productStatus !== "active" ||
        row.productArchivedAt !== null ||
        row.sellerStatus !== "active" ||
        !row.categoryActive
      ) {
        issues.push({
          code: "INACTIVE",
          variantId: reqLine.variantId,
          productName: row?.productName,
          message: row
            ? `${row.productName} (${row.variantName}) is no longer available.`
            : "An item in your cart is no longer available.",
          blocking: true,
        });
        continue;
      }

      const availableStock = Math.max(0, (row.onHand ?? 0) - (row.reserved ?? 0));

      if (
        reqLine.expectedPricePaise !== undefined &&
        reqLine.expectedPricePaise !== row.pricePaise
      ) {
        issues.push({
          code: "PRICE_CHANGED",
          variantId: row.variantId,
          productName: row.productName,
          message: `Price for ${row.productName} (${row.variantName}) changed from ₹${(reqLine.expectedPricePaise / 100).toFixed(0)} to ₹${(row.pricePaise / 100).toFixed(0)}.`,
          blocking: true,
        });
      }

      if (availableStock <= 0) {
        issues.push({
          code: "OUT_OF_STOCK",
          variantId: row.variantId,
          productName: row.productName,
          message: `${row.productName} (${row.variantName}) is currently out of stock.`,
          blocking: true,
        });
        continue;
      }

      let effectiveQty = Math.min(20, reqLine.quantity);
      if (effectiveQty > availableStock) {
        issues.push({
          code: "QTY_REDUCED",
          variantId: row.variantId,
          productName: row.productName,
          message: `Only ${availableStock} left for ${row.productName} (${row.variantName}) — quantity reduced from ${reqLine.quantity}.`,
          blocking: true,
        });
        effectiveQty = availableStock;
      }

      const lineSubtotalPaise = row.pricePaise * effectiveQty;

      quotedLines.push({
        variantId: row.variantId,
        productId: row.productId,
        productSlug: row.productSlug,
        productName: row.productName,
        variantName: row.variantName,
        sku: row.sku,
        sellerId: row.sellerId,
        sellerName: row.sellerName,
        categoryId: row.categoryId,
        parentCategoryId: row.parentCategoryId,
        imageUrl: imageMap.get(row.productId) ?? null,
        unitPricePaise: row.pricePaise,
        unitMrpPaise: row.mrpPaise,
        requestedQuantity: reqLine.quantity,
        quantity: effectiveQty,
        availableStock,
        lineSubtotalPaise,
        lineDiscountPaise: 0,
        lineTotalPaise: lineSubtotalPaise,
      });
    }
  }

  const itemsSubtotalPaise = quotedLines.reduce(
    (sum, line) => sum + line.lineSubtotalPaise,
    0,
  );

  let appliedCoupon: QuoteResult["coupon"] = null;
  let couponError: CouponErrorCode | null = null;
  let couponErrorMessage: string | null = null;
  let discountPaise = 0;

  if (input.couponCode && input.couponCode.trim() !== "" && quotedLines.length > 0) {
    const evalRes = await evaluateCoupon(
      {
        code: input.couponCode,
        userId: input.userId,
        lines: quotedLines,
      },
      dbOrTx,
    );

    if (evalRes.valid) {
      discountPaise = evalRes.discountPaise;
      appliedCoupon = {
        id: evalRes.couponId,
        code: evalRes.code,
        description: evalRes.description,
        discountPaise: evalRes.discountPaise,
      };
      for (const line of quotedLines) {
        const ld = evalRes.lineDiscounts.get(line.variantId) ?? 0;
        line.lineDiscountPaise = ld;
        line.lineTotalPaise = Math.max(0, line.lineSubtotalPaise - ld);
      }
    } else {
      couponError = evalRes.errorCode;
      couponErrorMessage = evalRes.message;
      issues.push({
        code: "COUPON_INVALID",
        message: evalRes.message,
        blocking: false,
      });
    }
  }

  // Shipping & PIN code checks
  const trimmedPin = input.pincode?.trim() || null;
  let serviceable: boolean | null = null;
  let shippingBaseFee = settings.flatFeePaise;
  let zoneCodAvailable = settings.codEnabled;
  let etaMinDays: number | null = null;
  let etaMaxDays: number | null = null;

  if (trimmedPin) {
    const [zone] = await dbOrTx
      .select({
        isServiceable: deliveryZones.isServiceable,
        codAvailable: deliveryZones.codAvailable,
        etaMinDays: deliveryZones.etaMinDays,
        etaMaxDays: deliveryZones.etaMaxDays,
        shippingFeePaise: deliveryZones.shippingFeePaise,
        notes: deliveryZones.notes,
      })
      .from(deliveryZones)
      .where(eq(deliveryZones.pincode, trimmedPin))
      .limit(1);

    if (!zone) {
      const known = KNOWN_RAMGARH_AREAS[trimmedPin];
      if (known) {
        serviceable = true;
        shippingBaseFee = settings.flatFeePaise;
        zoneCodAvailable = settings.codEnabled;
        etaMinDays = 2;
        etaMaxDays = 4;
      } else if (
        settings.allowAllPincodesInDev &&
        env.NODE_ENV !== "production" &&
        env.NODE_ENV !== "test"
      ) {
        serviceable = true;
        shippingBaseFee = settings.flatFeePaise;
        zoneCodAvailable = settings.codEnabled;
      } else {
        serviceable = false;
        zoneCodAvailable = false;
        issues.push({
          code: "NOT_SERVICEABLE",
          message: `Delivery is not yet available to PIN code ${trimmedPin}.`,
          blocking: true,
        });
      }
    } else if (!zone.isServiceable) {
      serviceable = false;
      zoneCodAvailable = false;
      issues.push({
        code: "NOT_SERVICEABLE",
        message: zone.notes
          ? zone.notes
          : `Delivery is not yet available to PIN code ${trimmedPin}.`,
        blocking: true,
      });
    } else {
      serviceable = true;
      shippingBaseFee = zone.shippingFeePaise ?? settings.flatFeePaise;
      zoneCodAvailable = settings.codEnabled && zone.codAvailable;
      etaMinDays = zone.etaMinDays;
      etaMaxDays = zone.etaMaxDays;
    }
  }

  const netMerchandise = Math.max(0, itemsSubtotalPaise - discountPaise);
  const shippingPaise =
    quotedLines.length === 0
      ? 0
      : netMerchandise >= settings.freeShippingThresholdPaise
        ? 0
        : shippingBaseFee;

  const totalPaise = netMerchandise + shippingPaise;
  const codEligible =
    zoneCodAvailable &&
    settings.codEnabled &&
    totalPaise <= settings.codMaxOrderPaise &&
    (trimmedPin ? serviceable === true : true);

  if (trimmedPin && serviceable === true && !codEligible) {
    issues.push({
      code: "COD_UNAVAILABLE",
      message:
        totalPaise > settings.codMaxOrderPaise
          ? `Cash on Delivery is available up to ₹${(settings.codMaxOrderPaise / 100).toFixed(0)}.`
          : `Cash on Delivery is not available for PIN code ${trimmedPin}.`,
      blocking: false,
    });
  }

  return {
    lines: quotedLines,
    itemsSubtotalPaise,
    discountPaise,
    shippingPaise,
    freeShippingThresholdPaise: settings.freeShippingThresholdPaise,
    totalPaise,
    coupon: appliedCoupon,
    couponError,
    couponErrorMessage,
    pincodeChecked: trimmedPin,
    serviceable,
    codEligible,
    codMaxOrderPaise: settings.codMaxOrderPaise,
    etaMinDays,
    etaMaxDays,
    issues,
    hasBlockingIssues: issues.some((i) => i.blocking),
  };
}

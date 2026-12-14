import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db/client";
import { user, userAddresses } from "@/server/db/schema/auth";
import {
  categories,
  productVariants,
  products,
} from "@/server/db/schema/catalog";
import { coupons } from "@/server/db/schema/coupons";
import { deliveryZones, localities } from "@/server/db/schema/geo";
import { orders } from "@/server/db/schema/orders";
import { runSeed } from "@/server/db/seed";
import { placeOrder } from "@/server/services/checkout";
import { quote } from "@/server/services/pricing";
import {
  closeTestDb,
  ensureTestDbMigrated,
  truncateAllTables,
} from "../setup/db";

describe("Pricing & Coupons Engine", () => {
  beforeAll(async () => {
    await ensureTestDbMigrated();
  });

  beforeEach(async () => {
    await truncateAllTables();
    await runSeed({ silent: true });
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it("applies percentage cap, fixed min-order, expired rejection, first-order rule, and shipping thresholds", async () => {
    const [customer] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, "customer1@tokrie.local"))
      .limit(1);

    const [loc] = await db
      .select({ id: localities.id })
      .from(localities)
      .where(eq(localities.slug, "ramgarh-block"))
      .limit(1);

    await db
      .insert(deliveryZones)
      .values({
        pincode: "829122",
        localityId: loc!.id,
        isServiceable: true,
        codAvailable: true,
        etaMinDays: 2,
        etaMaxDays: 4,
        shippingFeePaise: 3000,
      })
      .onConflictDoUpdate({
        target: deliveryZones.pincode,
        set: {
          localityId: loc!.id,
          isServiceable: true,
          codAvailable: true,
          etaMinDays: 2,
          etaMaxDays: 4,
          shippingFeePaise: 3000,
        },
      });

    // Ensure customer1 starts with zero prior orders before testing WELCOME10 first-order eligibility.
    await db.delete(orders).where(eq(orders.userId, customer!.id));

    const variants = await db
      .select({
        variantId: productVariants.id,
        pricePaise: productVariants.pricePaise,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(products.slug, "demo-mango-pickle-mustard-oil"))
      .limit(2);

    const v1 = variants[0]!; // ₹149 (14900)

    // 1. WELCOME10 on ₹149 * 2 = ₹298 (29800) -> 10% = 2980 paise; shipping ₹30 (below ₹499 free threshold)
    const q1 = await quote({
      lines: [{ variantId: v1.variantId, quantity: 2 }],
      couponCode: "WELCOME10",
      pincode: "829122",
      userId: customer!.id,
    });
    expect(q1.itemsSubtotalPaise).toBe(v1.pricePaise * 2);
    expect(q1.discountPaise).toBe(Math.floor((v1.pricePaise * 2 * 10) / 100));
    expect(q1.shippingPaise).toBe(3000);
    expect(q1.totalPaise).toBe(
      q1.itemsSubtotalPaise - q1.discountPaise + q1.shippingPaise,
    );

    // 2. WELCOME10 capped at ₹100 (10000 paise) + free shipping when net >= ₹499
    const qCap = await quote({
      lines: [{ variantId: v1.variantId, quantity: 10 }],
      couponCode: "WELCOME10",
      pincode: "829122",
      userId: customer!.id,
    });
    expect(qCap.discountPaise).toBe(10000);
    expect(qCap.shippingPaise).toBe(0);

    // 3. EXPIRED5 fails with COUPON_EXPIRED
    const qExp = await quote({
      lines: [{ variantId: v1.variantId, quantity: 2 }],
      couponCode: "EXPIRED5",
      pincode: "829122",
      userId: customer!.id,
    });
    expect(qExp.discountPaise).toBe(0);
    expect(qExp.couponError).toBe("COUPON_EXPIRED");

    // 4. FLAT50 below ₹499 fails with COUPON_MIN_ORDER; above ₹499 succeeds
    const qFlatLow = await quote({
      lines: [{ variantId: v1.variantId, quantity: 1 }],
      couponCode: "FLAT50",
      pincode: "829122",
      userId: customer!.id,
    });
    expect(qFlatLow.couponError).toBe("COUPON_MIN_ORDER");

    const qFlatOk = await quote({
      lines: [{ variantId: v1.variantId, quantity: 4 }],
      couponCode: "FLAT50",
      pincode: "829122",
      userId: customer!.id,
    });
    expect(qFlatOk.discountPaise).toBe(5000);

    // 5. First-order rule rejects customer who already placed a non-cancelled order
    const [addr] = await db
      .select({ id: userAddresses.id })
      .from(userAddresses)
      .where(eq(userAddresses.userId, customer!.id))
      .limit(1);

    const placed = await placeOrder(customer!.id, {
      idempotencyKey: crypto.randomUUID(),
      addressId: addr!.id,
      paymentMethod: "cod",
      buyNow: { variantId: v1.variantId, quantity: 1 },
    });
    expect(placed.outcome).toBe("created");

    const nonCancelled = await db
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.userId, customer!.id));
    expect(nonCancelled.length).toBeGreaterThan(0);

    const qFirstOrderRejected = await quote({
      lines: [{ variantId: v1.variantId, quantity: 2 }],
      couponCode: "WELCOME10",
      pincode: "829122",
      userId: customer!.id,
    });
    expect(qFirstOrderRejected.couponError).toBe("COUPON_FIRST_ORDER_ONLY");
  });

  it("scopes category coupons to matching category subtree and rounds percentage discounts down", async () => {
    const [foodCat] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, "food-and-groceries"))
      .limit(1);

    await db.insert(coupons).values({
      code: "FOOD15",
      description: "15% off food items",
      type: "percentage",
      value: 15,
      minOrderPaise: 0,
      scope: "categories",
      categoryIds: [foodCat!.id],
      isActive: true,
    });

    const [pickleVariant] = await db
      .select({
        variantId: productVariants.id,
        pricePaise: productVariants.pricePaise,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(products.slug, "demo-mango-pickle-mustard-oil"))
      .limit(1);

    const [basketVariant] = await db
      .select({
        variantId: productVariants.id,
        pricePaise: productVariants.pricePaise,
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(products.slug, "demo-handwoven-bamboo-tokri"))
      .limit(1);

    // Override price to odd paise to test rounding down cleanly
    await db
      .update(productVariants)
      .set({ pricePaise: 1005, mrpPaise: 1200 })
      .where(eq(productVariants.id, pickleVariant!.variantId));

    const q = await quote({
      lines: [
        { variantId: pickleVariant!.variantId, quantity: 1 },
        { variantId: basketVariant!.variantId, quantity: 1 },
      ],
      couponCode: "FOOD15",
    });

    // 15% of 1005 = 150.75 -> rounds DOWN to 150 paise, only on food item!
    expect(q.discountPaise).toBe(150);
    const pickleLine = q.lines.find(
      (l) => l.variantId === pickleVariant!.variantId,
    );
    const basketLine = q.lines.find(
      (l) => l.variantId === basketVariant!.variantId,
    );
    expect(pickleLine?.lineDiscountPaise).toBe(150);
    expect(basketLine?.lineDiscountPaise).toBe(0);
  });
});

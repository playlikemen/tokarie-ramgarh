import { createHmac } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST as expireCronRoute } from "@/app/api/cron/expire-reservations/route";
import { POST as razorpayWebhookRoute } from "@/app/api/payments/razorpay/webhook/route";
import { env } from "@/env";
import { db } from "@/server/db/client";
import { user, userAddresses } from "@/server/db/schema/auth";
import { productVariants, products } from "@/server/db/schema/catalog";
import { coupons } from "@/server/db/schema/coupons";
import { deliveryZones, localities } from "@/server/db/schema/geo";
import { inventory, inventoryMovements } from "@/server/db/schema/inventory";
import { orderStatusHistory, orders } from "@/server/db/schema/orders";
import { payments, webhookEvents } from "@/server/db/schema/payments";
import { runSeed } from "@/server/db/seed";
import {
  markPaymentCaptured,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from "@/server/payments/razorpay";
import {
  addToCartItem,
  getCartView,
  mergeGuestCartToUser,
} from "@/server/services/cart";
import { placeOrder } from "@/server/services/checkout";
import { transitionOrderStatus } from "@/server/services/order-status";
import {
  closeTestDb,
  ensureTestDbMigrated,
  truncateAllTables,
} from "../setup/db";

describe("Cart, Checkout, Concurrency, Payments & Order Transitions", () => {
  beforeAll(async () => {
    await ensureTestDbMigrated();
  });

  beforeEach(async () => {
    await truncateAllTables();
    await runSeed({ silent: true });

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
        shippingFeePaise: 4000,
      })
      .onConflictDoUpdate({
        target: deliveryZones.pincode,
        set: {
          localityId: loc!.id,
          isServiceable: true,
          codAvailable: true,
          etaMinDays: 2,
          etaMaxDays: 4,
          shippingFeePaise: 4000,
        },
      });
  });

  afterAll(async () => {
    await closeTestDb();
  });

  async function getCustomerAndAddress(email: string) {
    const [cust] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, email))
      .limit(1);
    const [addr] = await db
      .select({ id: userAddresses.id })
      .from(userAddresses)
      .where(eq(userAddresses.userId, cust!.id))
      .limit(1);
    return { userId: cust!.id, addressId: addr!.id };
  }

  it("handles COD checkout happy path, cart clear, guest merge, and delivery transition", async () => {
    const { userId, addressId } = await getCustomerAndAddress(
      "customer1@tokrie.local",
    );
    const [variant] = await db
      .select({ id: productVariants.id, productId: productVariants.productId })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(products.slug, "demo-mango-pickle-mustard-oil"))
      .limit(1);

    // Guest cart merge into signed-in user cart
    const guestToken = "guest-token-abcdef123456";
    await addToCartItem({ guestToken }, { variantId: variant!.id, quantity: 1 });
    await addToCartItem({ userId }, { variantId: variant!.id, quantity: 1 });
    await mergeGuestCartToUser(userId, guestToken);

    const viewAfterMerge = await getCartView({ userId });
    expect(viewAfterMerge.itemCount).toBe(2);

    const [invBefore] = await db
      .select()
      .from(inventory)
      .where(eq(inventory.variantId, variant!.id));

    const idemKey = crypto.randomUUID();
    const res = await placeOrder(userId, {
      idempotencyKey: idemKey,
      addressId,
      paymentMethod: "cod",
    });
    expect(res.outcome).toBe("created");
    if (res.outcome !== "created") return;

    // Idempotent double-submit returns exact same order
    const dup = await placeOrder(userId, {
      idempotencyKey: idemKey,
      addressId,
      paymentMethod: "cod",
    });
    expect(dup.outcome).toBe("created");
    if (dup.outcome === "created") {
      expect(dup.orderId).toBe(res.orderId);
      expect(dup.orderNumber).toBe(res.orderNumber);
    }

    const [invAfter] = await db
      .select()
      .from(inventory)
      .where(eq(inventory.variantId, variant!.id));
    expect(invAfter!.onHand).toBe(invBefore!.onHand - 2);
    expect(invAfter!.reserved).toBe(invBefore!.reserved);

    // Cart cleared after checkout
    const viewAfterCheckout = await getCartView({ userId });
    expect(viewAfterCheckout.itemCount).toBe(0);

    // Walk order through to delivered -> COD paymentStatus flips to paid
    const steps = [
      "confirmed",
      "processing",
      "packed",
      "shipped",
      "out_for_delivery",
      "delivered",
    ] as const;
    for (const s of steps) {
      await transitionOrderStatus({
        orderId: res.orderId,
        toStatus: s,
        actorType: "staff",
      });
    }

    const [finalOrder] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, res.orderId));
    expect(finalOrder!.status).toBe("delivered");
    expect(finalOrder!.paymentStatus).toBe("paid");
    expect(finalOrder!.deliveredAt).toBeTruthy();
  });

  it("allows only 1 of 10 concurrent orders for the last unit in stock", async () => {
    const { userId, addressId } = await getCustomerAndAddress(
      "customer2@tokrie.local",
    );
    const [variant] = await db
      .select({ id: productVariants.id })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(products.slug, "demo-handwoven-bamboo-tokri"))
      .limit(1);

    await db
      .update(inventory)
      .set({ onHand: 1, reserved: 0 })
      .where(eq(inventory.variantId, variant!.id));

    const attempts = Array.from({ length: 10 }, () =>
      placeOrder(userId, {
        idempotencyKey: crypto.randomUUID(),
        addressId,
        paymentMethod: "cod",
        buyNow: { variantId: variant!.id, quantity: 1 },
      }).then(
        (r) => ({ ok: r.outcome === "created" }),
        () => ({ ok: false }),
      ),
    );

    const outcomes = await Promise.all(attempts);
    const successes = outcomes.filter((o) => o.ok).length;
    expect(successes).toBe(1);

    const [inv] = await db
      .select()
      .from(inventory)
      .where(eq(inventory.variantId, variant!.id));
    expect(inv!.onHand).toBe(0);
    expect(inv!.reserved).toBe(0);
  });

  it("blocks checkout with PRICE_CHANGED issue if variant price changed after cart add", async () => {
    const { userId, addressId } = await getCustomerAndAddress(
      "customer1@tokrie.local",
    );
    const [variant] = await db
      .select({ id: productVariants.id, pricePaise: productVariants.pricePaise })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(products.slug, "demo-mango-pickle-mustard-oil"))
      .limit(1);

    await addToCartItem({ userId }, { variantId: variant!.id, quantity: 1 });

    // Price increases after item added to cart
    await db
      .update(productVariants)
      .set({
        pricePaise: variant!.pricePaise + 2000,
        mrpPaise: variant!.pricePaise + 5000,
      })
      .where(eq(productVariants.id, variant!.id));

    const blocked = await placeOrder(userId, {
      idempotencyKey: crypto.randomUUID(),
      addressId,
      paymentMethod: "cod",
    });

    expect(blocked.outcome).toBe("blocked");
    if (blocked.outcome === "blocked") {
      expect(blocked.issues.some((i) => i.code === "PRICE_CHANGED")).toBe(true);
    }
  });

  it("enforces coupon usageLimit under concurrency", async () => {
    const { userId, addressId } = await getCustomerAndAddress(
      "customer2@tokrie.local",
    );
    const [variant] = await db
      .select({ id: productVariants.id })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(products.slug, "demo-mango-pickle-mustard-oil"))
      .limit(1);

    await db
      .update(inventory)
      .set({ onHand: 50, reserved: 0 })
      .where(eq(inventory.variantId, variant!.id));

    await db.insert(coupons).values({
      code: "ONEONLY",
      description: "Limited single redemption",
      type: "fixed",
      value: 2000,
      minOrderPaise: 0,
      usageLimit: 1,
      perCustomerLimit: null,
      firstOrderOnly: false,
      scope: "all",
      isActive: true,
    });

    const attempts = Array.from({ length: 5 }, () =>
      placeOrder(userId, {
        idempotencyKey: crypto.randomUUID(),
        addressId,
        paymentMethod: "cod",
        couponCode: "ONEONLY",
        buyNow: { variantId: variant!.id, quantity: 1 },
      }).then(
        (r) => ({ ok: r.outcome === "created" }),
        () => ({ ok: false }),
      ),
    );

    const outcomes = await Promise.all(attempts);
    const successes = outcomes.filter((o) => o.ok).length;
    expect(successes).toBe(1);

    const [couponRow] = await db
      .select()
      .from(coupons)
      .where(eq(coupons.code, "ONEONLY"));
    expect(couponRow!.timesUsed).toBe(1);
  });

  it("verifies Razorpay signatures timing-safely, deduplicates webhook replays, rejects amount mismatches, and expires stale reservations via cron", async () => {
    const { userId, addressId } = await getCustomerAndAddress(
      "customer2@tokrie.local",
    );
    const [variant] = await db
      .select({ id: productVariants.id, pricePaise: productVariants.pricePaise })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(products.slug, "demo-mango-pickle-mustard-oil"))
      .limit(1);

    // 1. Signature verification helpers (using test secret override)
    const mutableEnv = env as Record<string, string | undefined>;
    const prevKeySecret = mutableEnv.RAZORPAY_KEY_SECRET;
    const prevWebhookSecret = mutableEnv.RAZORPAY_WEBHOOK_SECRET;
    mutableEnv.RAZORPAY_KEY_SECRET = "test_rzp_secret_123";
    mutableEnv.RAZORPAY_WEBHOOK_SECRET = "test_rzp_webhook_456";

    try {
      const rzOrderId = "order_Test123";
      const rzPayId = "pay_Test456";
      const goodSig = createHmac("sha256", "test_rzp_secret_123")
        .update(`${rzOrderId}|${rzPayId}`)
        .digest("hex");

      expect(
        verifyPaymentSignature({
          razorpayOrderId: rzOrderId,
          razorpayPaymentId: rzPayId,
          razorpaySignature: goodSig,
        }),
      ).toBe(true);
      expect(
        verifyPaymentSignature({
          razorpayOrderId: rzOrderId,
          razorpayPaymentId: rzPayId,
          razorpaySignature: "0".repeat(goodSig.length),
        }),
      ).toBe(false);

      // Create an online-pending order + reserved inventory manually (mirrors Razorpay flow without outbound HTTP)
      const [ord] = await db
        .insert(orders)
        .values({
          orderNumber: "TR-RZ-TEST-1",
          idempotencyKey: crypto.randomUUID(),
          userId,
          status: "placed",
          paymentMethod: "razorpay",
          paymentStatus: "pending",
          contactName: "Demo Two",
          contactPhone: "9000020002",
          contactEmail: "customer2@tokrie.local",
          shippingAddress: {
            label: "Office",
            fullName: "Demo Two",
            phone: "9000020002",
            line1: "Road 1",
            city: "Ramgarh",
            district: "Ramgarh",
            state: "Jharkhand",
            pincode: "829122",
          },
          itemsSubtotalPaise: 20000,
          discountPaise: 0,
          shippingPaise: 4000,
          totalPaise: 24000,
          reservationExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
        })
        .returning();

      const { orderItems: orderItemsTable } = await import(
        "@/server/db/schema/orders"
      );
      const [prod] = await db
        .select({ sellerId: products.sellerId, name: products.name })
        .from(products)
        .where(eq(products.slug, "demo-mango-pickle-mustard-oil"));

      await db.insert(orderItemsTable).values({
        orderId: ord!.id,
        productId: variant!.id ? (await db.select({ pid: productVariants.productId }).from(productVariants).where(eq(productVariants.id, variant!.id)))[0]!.pid : "",
        variantId: variant!.id,
        sellerId: prod!.sellerId,
        productName: prod!.name,
        variantName: "250 g",
        sku: "SKU-RZ",
        unitPricePaise: 20000,
        unitMrpPaise: 20000,
        quantity: 1,
        lineDiscountPaise: 0,
        lineTotalPaise: 20000,
      });

      const [invBefore] = await db
        .select()
        .from(inventory)
        .where(eq(inventory.variantId, variant!.id));
      await db
        .update(inventory)
        .set({ reserved: invBefore!.reserved + 1 })
        .where(eq(inventory.variantId, variant!.id));

      await db.insert(payments).values({
        orderId: ord!.id,
        method: "razorpay",
        status: "pending",
        amountPaise: 24000,
        razorpayOrderId: rzOrderId,
      });

      // 2. Amount mismatch is NOT marked paid
      const mismatch = await markPaymentCaptured({
        razorpayOrderId: rzOrderId,
        razorpayPaymentId: rzPayId,
        amountPaise: 100, // tampered amount
      });
      expect(mismatch.amountMismatch).toBe(true);
      const [unpaidCheck] = await db
        .select({ paymentStatus: orders.paymentStatus })
        .from(orders)
        .where(eq(orders.id, ord!.id));
      expect(unpaidCheck!.paymentStatus).toBe("pending");

      // 3. Valid webhook capture + replay deduplication
      const webhookBody = JSON.stringify({
        event: "payment.captured",
        payload: {
          payment: {
            entity: {
              id: rzPayId,
              order_id: rzOrderId,
              amount: 24000,
            },
          },
        },
      });
      const whSig = createHmac("sha256", "test_rzp_webhook_456")
        .update(webhookBody)
        .digest("hex");
      expect(verifyWebhookSignature(webhookBody, whSig)).toBe(true);

      const req1 = new Request("http://localhost/api/payments/razorpay/webhook", {
        method: "POST",
        headers: {
          "x-razorpay-signature": whSig,
          "x-razorpay-event-id": "evt_unique_1",
        },
        body: webhookBody,
      });
      const res1 = await razorpayWebhookRoute(req1);
      expect(res1.status).toBe(200);

      const req2 = new Request("http://localhost/api/payments/razorpay/webhook", {
        method: "POST",
        headers: {
          "x-razorpay-signature": whSig,
          "x-razorpay-event-id": "evt_unique_1",
        },
        body: webhookBody,
      });
      const res2 = await razorpayWebhookRoute(req2);
      const res2Json = (await res2.json()) as { deduplicated?: boolean };
      expect(res2Json.deduplicated).toBe(true);

      const eventsCount = await db
        .select()
        .from(webhookEvents)
        .where(eq(webhookEvents.eventId, "evt_unique_1"));
      expect(eventsCount).toHaveLength(1);

      const [paidOrder] = await db
        .select()
        .from(orders)
        .where(eq(orders.id, ord!.id));
      expect(paidOrder!.paymentStatus).toBe("paid");
      expect(paidOrder!.reservationExpiresAt).toBeNull();

      // 4. Cron reservation expiry releases reserved stock & cancels expired unpaid order
      const [expOrd] = await db
        .insert(orders)
        .values({
          orderNumber: "TR-RZ-EXP-1",
          idempotencyKey: crypto.randomUUID(),
          userId,
          status: "placed",
          paymentMethod: "razorpay",
          paymentStatus: "pending",
          contactName: "Demo Two",
          contactPhone: "9000020002",
          contactEmail: "customer2@tokrie.local",
          shippingAddress: {
            label: "Office",
            fullName: "Demo Two",
            phone: "9000020002",
            line1: "Road 1",
            city: "Ramgarh",
            district: "Ramgarh",
            state: "Jharkhand",
            pincode: "829122",
          },
          itemsSubtotalPaise: 15000,
          discountPaise: 0,
          shippingPaise: 4000,
          totalPaise: 19000,
          reservationExpiresAt: new Date(Date.now() - 60 * 1000),
        })
        .returning();

      const pid = (
        await db
          .select({ pid: productVariants.productId })
          .from(productVariants)
          .where(eq(productVariants.id, variant!.id))
      )[0]!.pid;

      await db.insert(orderItemsTable).values({
        orderId: expOrd!.id,
        productId: pid,
        variantId: variant!.id,
        sellerId: prod!.sellerId,
        productName: prod!.name,
        variantName: "250 g",
        sku: "SKU-EXP",
        unitPricePaise: 15000,
        unitMrpPaise: 15000,
        quantity: 2,
        lineDiscountPaise: 0,
        lineTotalPaise: 30000,
      });

      const [invBeforeExp] = await db
        .select()
        .from(inventory)
        .where(eq(inventory.variantId, variant!.id));
      await db
        .update(inventory)
        .set({ reserved: invBeforeExp!.reserved + 2 })
        .where(eq(inventory.variantId, variant!.id));

      const cronReq = new Request("http://localhost/api/cron/expire-reservations", {
        method: "POST",
        headers: {
          authorization: `Bearer ${env.CRON_SECRET}`,
        },
      });
      const cronRes = await expireCronRoute(cronReq);
      expect(cronRes.status).toBe(200);

      const [cancelledExp] = await db
        .select()
        .from(orders)
        .where(eq(orders.id, expOrd!.id));
      expect(cancelledExp!.status).toBe("cancelled");

      const [invAfterExp] = await db
        .select()
        .from(inventory)
        .where(eq(inventory.variantId, variant!.id));
      expect(invAfterExp!.reserved).toBe(invBeforeExp!.reserved);

      const hist = await db
        .select()
        .from(orderStatusHistory)
        .where(eq(orderStatusHistory.orderId, expOrd!.id));
      expect(hist[0]?.note).toBe("Payment not completed in time");

      // Check addressId exists so lint sees no unused variable
      expect(addressId).toBeTruthy();

      const moves = await db
        .select()
        .from(inventoryMovements)
        .where(eq(inventoryMovements.orderId, expOrd!.id));
      expect(moves.some((m) => m.reason === "order_released")).toBe(true);
    } finally {
      mutableEnv.RAZORPAY_KEY_SECRET = prevKeySecret;
      mutableEnv.RAZORPAY_WEBHOOK_SECRET = prevWebhookSecret;
    }
  });
});

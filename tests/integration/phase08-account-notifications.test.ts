import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { env } from "@/env";
import { db } from "@/server/db/client";
import { user, userAddresses } from "@/server/db/schema/auth";
import { productVariants, products } from "@/server/db/schema/catalog";
import { deliveryZones, localities } from "@/server/db/schema/geo";
import { inventory } from "@/server/db/schema/inventory";
import {
  notificationDeliveries,
  notifications,
} from "@/server/db/schema/notifications";
import { orders } from "@/server/db/schema/orders";
import { payments } from "@/server/db/schema/payments";
import { runSeed } from "@/server/db/seed";
import type { EmailProvider } from "@/server/notifications/email";
import {
  getCustomerOrderDetail,
  getCustomerOverview,
  listCustomerOrders,
  updateCustomerProfile,
} from "@/server/services/account-orders";
import { placeOrder } from "@/server/services/checkout";
import { dispatchNotificationById } from "@/server/services/notifications";
import { transitionOrderStatus } from "@/server/services/order-status";
import {
  closeTestDb,
  ensureTestDbMigrated,
  truncateAllTables,
} from "../setup/db";

describe("Phase 08 — Customer Account, Order Isolation, Transitions & Notifications", () => {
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
      .select({ id: user.id, name: user.name, email: user.email })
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

  async function getActiveVariantId() {
    const [variant] = await db
      .select({ id: productVariants.id })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(products.slug, "demo-mango-pickle-mustard-oil"))
      .limit(1);
    return variant!.id;
  }

  it("enforces strict order & invoice ownership and masks payment references", async () => {
    const customerA = await getCustomerAndAddress("customer1@tokrie.local");
    const customerB = await getCustomerAndAddress("customer2@tokrie.local");
    const variantId = await getActiveVariantId();

    const placedB = await placeOrder(customerB.userId, {
      idempotencyKey: crypto.randomUUID(),
      addressId: customerB.addressId,
      paymentMethod: "cod",
      buyNow: { variantId, quantity: 1 },
    });
    expect(placedB.outcome).toBe("created");
    if (placedB.outcome !== "created") return;

    // Simulate a gateway payment record to verify masked ref display (last 8 chars)
    await db.insert(payments).values({
      orderId: placedB.orderId,
      method: "razorpay",
      status: "captured",
      amountPaise: placedB.totalPaise,
      razorpayOrderId: "order_TestMask0001",
      razorpayPaymentId: "pay_TestABCD12345678",
    });

    // Customer A cannot read Customer B's order detail or invoice data
    const forbiddenDetail = await getCustomerOrderDetail(
      customerA.userId,
      placedB.orderId,
    );
    expect(forbiddenDetail).toBeNull();

    // Non-UUID order id safely returns null
    expect(
      await getCustomerOrderDetail(customerA.userId, "not-a-valid-uuid"),
    ).toBeNull();

    // Customer A's order list never includes Customer B's order
    const listA = await listCustomerOrders(customerA.userId, { filter: "all" });
    expect(listA.orders.some((o) => o.id === placedB.orderId)).toBe(false);

    // Customer A cannot transition Customer B's order
    await expect(
      transitionOrderStatus({
        orderId: placedB.orderId,
        toStatus: "cancelled",
        actorType: "customer",
        actorUserId: customerA.userId,
        note: "Unauthorized attempt",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    // Customer B sees their order with masked payment reference (last 8 chars)
    const ownerDetail = await getCustomerOrderDetail(
      customerB.userId,
      placedB.orderId,
    );
    expect(ownerDetail).not.toBeNull();
    expect(ownerDetail!.order.orderNumber).toBe(placedB.orderNumber);
    expect(ownerDetail!.paymentInfo.maskedPaymentRef).toContain("12345678");
    expect(ownerDetail!.paymentInfo.maskedPaymentRef).not.toContain(
      "pay_TestABCD",
    );
  });

  it("handles direct COD cancellation, post-confirmation cancellation requests, and return window enforcement", async () => {
    const customer = await getCustomerAndAddress("customer1@tokrie.local");
    const variantId = await getActiveVariantId();

    // 1. Placed unpaid COD -> direct cancel succeeds and restores inventory
    const [invBefore] = await db
      .select()
      .from(inventory)
      .where(eq(inventory.variantId, variantId));

    const order1 = await placeOrder(customer.userId, {
      idempotencyKey: crypto.randomUUID(),
      addressId: customer.addressId,
      paymentMethod: "cod",
      buyNow: { variantId, quantity: 2 },
    });
    expect(order1.outcome).toBe("created");
    if (order1.outcome !== "created") return;

    const detail1Before = await getCustomerOrderDetail(
      customer.userId,
      order1.orderId,
    );
    expect(detail1Before!.actions.canDirectCancel).toBe(true);
    expect(detail1Before!.actions.canRequestCancel).toBe(false);

    const cancelRes = await transitionOrderStatus({
      orderId: order1.orderId,
      toStatus: "cancelled",
      actorType: "customer",
      actorUserId: customer.userId,
      note: "Changed mind before confirmation",
    });
    expect(cancelRes.toStatus).toBe("cancelled");

    const [invAfter] = await db
      .select()
      .from(inventory)
      .where(eq(inventory.variantId, variantId));
    expect(invAfter!.onHand).toBe(invBefore!.onHand);

    // 2. Confirmed order -> direct cancel blocked; cancellation_requested allowed
    const order2 = await placeOrder(customer.userId, {
      idempotencyKey: crypto.randomUUID(),
      addressId: customer.addressId,
      paymentMethod: "cod",
      buyNow: { variantId, quantity: 1 },
    });
    expect(order2.outcome).toBe("created");
    if (order2.outcome !== "created") return;

    await transitionOrderStatus({
      orderId: order2.orderId,
      toStatus: "confirmed",
      actorType: "staff",
      note: "Confirmed",
    });

    const detail2Confirmed = await getCustomerOrderDetail(
      customer.userId,
      order2.orderId,
    );
    expect(detail2Confirmed!.actions.canDirectCancel).toBe(false);
    expect(detail2Confirmed!.actions.canRequestCancel).toBe(true);

    await expect(
      transitionOrderStatus({
        orderId: order2.orderId,
        toStatus: "cancelled",
        actorType: "customer",
        actorUserId: customer.userId,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });

    const reqCancelRes = await transitionOrderStatus({
      orderId: order2.orderId,
      toStatus: "cancellation_requested",
      actorType: "customer",
      actorUserId: customer.userId,
      note: "Need to reschedule delivery",
    });
    expect(reqCancelRes.toStatus).toBe("cancellation_requested");

    // 3. Delivered order -> enforces returnWindowDays
    const order3 = await placeOrder(customer.userId, {
      idempotencyKey: crypto.randomUUID(),
      addressId: customer.addressId,
      paymentMethod: "cod",
      buyNow: { variantId, quantity: 1 },
    });
    expect(order3.outcome).toBe("created");
    if (order3.outcome !== "created") return;

    for (const s of [
      "confirmed",
      "processing",
      "packed",
      "shipped",
      "out_for_delivery",
      "delivered",
    ] as const) {
      await transitionOrderStatus({
        orderId: order3.orderId,
        toStatus: s,
        actorType: "staff",
      });
    }

    // Outside default 7-day return window -> rejected and action flag is false
    await db
      .update(orders)
      .set({
        deliveredAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
      })
      .where(eq(orders.id, order3.orderId));

    const expiredDetail = await getCustomerOrderDetail(
      customer.userId,
      order3.orderId,
    );
    expect(expiredDetail!.actions.canRequestReturn).toBe(false);

    await expect(
      transitionOrderStatus({
        orderId: order3.orderId,
        toStatus: "return_requested",
        actorType: "customer",
        actorUserId: customer.userId,
        note: "Too late return attempt",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });

    // Within 7-day window -> succeeds
    await db
      .update(orders)
      .set({
        deliveredAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      })
      .where(eq(orders.id, order3.orderId));

    const validDetail = await getCustomerOrderDetail(
      customer.userId,
      order3.orderId,
    );
    expect(validDetail!.actions.canRequestReturn).toBe(true);

    const returnRes = await transitionOrderStatus({
      orderId: order3.orderId,
      toStatus: "return_requested",
      actorType: "customer",
      actorUserId: customer.userId,
      note: "Jar seal was loose on delivery",
    });
    expect(returnRes.toStatus).toBe("return_requested");
  });

  it("records skipped when RESEND_API_KEY is absent and sent when passed a mocked EmailProvider", async () => {
    const customer = await getCustomerAndAddress("customer1@tokrie.local");

    const mutableEnv = env as Record<string, string | undefined>;
    const prevKey = mutableEnv.RESEND_API_KEY;
    const prevFrom = mutableEnv.EMAIL_FROM;
    delete mutableEnv.RESEND_API_KEY;
    delete mutableEnv.EMAIL_FROM;

    try {
      const [notif1] = await db
        .insert(notifications)
        .values({
          userId: customer.userId,
          type: "order_placed",
          title: "Test notification skipped",
          body: "Email should be recorded as skipped when not configured.",
          href: "/account/orders",
        })
        .returning({ id: notifications.id });

      const skippedOutcome = await dispatchNotificationById(notif1!.id);
      expect(skippedOutcome.emailStatus).toBe("skipped");
      expect(skippedOutcome.smsStatus).toBe("skipped");
      expect(skippedOutcome.whatsappStatus).toBe("skipped");

      const [emailDeliverySkipped] = await db
        .select()
        .from(notificationDeliveries)
        .where(
          and(
            eq(notificationDeliveries.notificationId, notif1!.id),
            eq(notificationDeliveries.channel, "email"),
          ),
        );
      expect(emailDeliverySkipped!.status).toBe("skipped");

      // Now pass a mocked EmailProvider returning sent + providerMessageId
      const [notif2] = await db
        .insert(notifications)
        .values({
          userId: customer.userId,
          type: "order_confirmed",
          title: "Test notification sent",
          body: "Mocked provider should record sent status.",
          href: "/account/orders",
        })
        .returning({ id: notifications.id });

      const mockProvider: EmailProvider = {
        send: async () => ({
          status: "sent",
          providerMessageId: "re_test_123",
        }),
      };

      const sentOutcome = await dispatchNotificationById(
        notif2!.id,
        mockProvider,
      );
      expect(sentOutcome.emailStatus).toBe("sent");

      const [emailDeliverySent] = await db
        .select()
        .from(notificationDeliveries)
        .where(
          and(
            eq(notificationDeliveries.notificationId, notif2!.id),
            eq(notificationDeliveries.channel, "email"),
          ),
        );
      expect(emailDeliverySent!.status).toBe("sent");
      expect(emailDeliverySent!.providerMessageId).toBe("re_test_123");
    } finally {
      if (prevKey !== undefined) mutableEnv.RESEND_API_KEY = prevKey;
      if (prevFrom !== undefined) mutableEnv.EMAIL_FROM = prevFrom;
    }
  });

  it("updates customer profile and returns customer overview counts", async () => {
    const customer = await getCustomerAndAddress("customer2@tokrie.local");

    const updated = await updateCustomerProfile(customer.userId, {
      name: "Updated Demo Two",
      phone: "9876543219",
    });
    expect(updated.name).toBe("Updated Demo Two");
    expect(updated.phone).toBe("9876543219");

    const overview = await getCustomerOverview(customer.userId);
    expect(overview.addressCount).toBeGreaterThanOrEqual(1);
    expect(overview.recentOrders.length).toBeLessThanOrEqual(3);
  });
});

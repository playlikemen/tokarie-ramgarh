import "server-only";
import { and, asc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { user, userAddresses } from "@/server/db/schema/auth";
import { productVariants, products } from "@/server/db/schema/catalog";
import { inventory } from "@/server/db/schema/inventory";
import { orders } from "@/server/db/schema/orders";
import { placeOrder } from "@/server/services/checkout";
import { transitionOrderStatus } from "@/server/services/order-status";

const SEED_ORDER_SPECS = [
  {
    key: "11111111-1111-4111-8111-000000000001",
    customerEmail: "customer1@tokrie.local",
    steps: [] as const,
  },
  {
    key: "11111111-1111-4111-8111-000000000002",
    customerEmail: "customer1@tokrie.local",
    steps: [{ to: "confirmed" as const, note: "Order verified by operations" }],
  },
  {
    key: "11111111-1111-4111-8111-000000000003",
    customerEmail: "customer2@tokrie.local",
    steps: [
      { to: "confirmed" as const, note: "Order confirmed" },
      { to: "processing" as const, note: "Picked by seller" },
      { to: "packed" as const, note: "Packed safely for dispatch" },
    ],
  },
  {
    key: "11111111-1111-4111-8111-000000000004",
    customerEmail: "customer2@tokrie.local",
    steps: [
      { to: "confirmed" as const, note: "Order confirmed" },
      { to: "processing" as const, note: "Processing" },
      { to: "packed" as const, note: "Packed" },
      {
        to: "shipped" as const,
        note: "Dispatched via local courier",
        courierName: "India Post (Demo)",
        trackingNumber: "TRDEMO000124IN",
      },
    ],
  },
  {
    key: "11111111-1111-4111-8111-000000000005",
    customerEmail: "customer1@tokrie.local",
    steps: [
      { to: "confirmed" as const, note: "Order confirmed" },
      { to: "processing" as const, note: "Processing" },
      { to: "packed" as const, note: "Packed" },
      { to: "shipped" as const, note: "Shipped" },
      { to: "out_for_delivery" as const, note: "Out for delivery" },
      { to: "delivered" as const, note: "Delivered and COD collected" },
    ],
  },
  {
    key: "11111111-1111-4111-8111-000000000006",
    customerEmail: "customer2@tokrie.local",
    steps: [
      {
        to: "cancelled" as const,
        actor: "customer" as const,
        note: "Demo customer cancelled order before confirmation",
      },
    ],
  },
  {
    key: "11111111-1111-4111-8111-000000000007",
    customerEmail: "customer1@tokrie.local",
    steps: [
      { to: "confirmed" as const, note: "Order confirmed" },
      { to: "processing" as const, note: "Processing" },
      { to: "packed" as const, note: "Packed" },
      { to: "shipped" as const, note: "Shipped" },
      { to: "out_for_delivery" as const, note: "Out for delivery" },
      { to: "delivered" as const, note: "Delivered" },
      {
        to: "return_requested" as const,
        actor: "customer" as const,
        note: "Sample return request for demo testing",
      },
    ],
  },
];

export async function seedOrders(): Promise<void> {
  const existing = await db
    .select({ id: orders.id })
    .from(orders)
    .where(eq(orders.idempotencyKey, SEED_ORDER_SPECS[0]!.key))
    .limit(1);

  if (existing.length > 0) {
    return;
  }

  const [staffActor] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, "admin@tokrie.local"))
    .limit(1);

  const variantPool = await db
    .select({
      variantId: productVariants.id,
      available: sql<number>`(${inventory.onHand} - ${inventory.reserved})::int`,
    })
    .from(productVariants)
    .innerJoin(products, eq(productVariants.productId, products.id))
    .innerJoin(inventory, eq(productVariants.id, inventory.variantId))
    .where(
      and(
        eq(products.status, "active"),
        eq(productVariants.isActive, true),
        gt(sql`(${inventory.onHand} - ${inventory.reserved})`, 3),
      ),
    )
    .orderBy(asc(productVariants.sku))
    .limit(10);

  if (variantPool.length === 0) return;

  for (let i = 0; i < SEED_ORDER_SPECS.length; i += 1) {
    const spec = SEED_ORDER_SPECS[i]!;
    const [existingOrder] = await db
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.idempotencyKey, spec.key))
      .limit(1);

    if (existingOrder) continue;

    const [customer] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, spec.customerEmail))
      .limit(1);

    if (!customer) continue;

    const [addr] = await db
      .select({ id: userAddresses.id })
      .from(userAddresses)
      .where(eq(userAddresses.userId, customer.id))
      .limit(1);

    if (!addr) continue;

    const variant = variantPool[i % variantPool.length]!;
    const placed = await placeOrder(customer.id, {
      idempotencyKey: spec.key,
      addressId: addr.id,
      paymentMethod: "cod",
      buyNow: { variantId: variant.variantId, quantity: 1 },
    });

    if (placed.outcome !== "created") continue;

    for (const step of spec.steps) {
      const actorType = "actor" in step && step.actor === "customer"
        ? ("customer" as const)
        : ("staff" as const);
      await transitionOrderStatus({
        orderId: placed.orderId,
        toStatus: step.to,
        actorType,
        actorUserId:
          actorType === "customer" ? customer.id : (staffActor?.id ?? null),
        note: step.note,
        courierName: "courierName" in step ? step.courierName : undefined,
        trackingNumber:
          "trackingNumber" in step ? step.trackingNumber : undefined,
      });
    }
  }
}

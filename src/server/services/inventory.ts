import "server-only";
import { and, gte, sql } from "drizzle-orm";
import type { DbTransaction } from "@/server/db/client";
import { inventory, inventoryMovements } from "@/server/db/schema/inventory";
import { AppError } from "@/server/errors";

export interface InventoryLineDelta {
  variantId: string;
  quantity: number;
}

function sortByVariantId(items: InventoryLineDelta[]): InventoryLineDelta[] {
  // Collapse duplicates by variantId and sort ascending to enforce consistent lock order.
  const merged = new Map<string, number>();
  for (const item of items) {
    if (item.quantity <= 0) continue;
    merged.set(item.variantId, (merged.get(item.variantId) ?? 0) + item.quantity);
  }
  return Array.from(merged.entries())
    .map(([variantId, quantity]) => ({ variantId, quantity }))
    .sort((a, b) => a.variantId.localeCompare(b.variantId));
}

export async function reserveStock(
  tx: DbTransaction,
  items: InventoryLineDelta[],
  meta: {
    orderId: string;
    actorUserId?: string | null;
    note?: string;
  },
): Promise<void> {
  const ordered = sortByVariantId(items);
  for (const item of ordered) {
    const updated = await tx
      .update(inventory)
      .set({
        reserved: sql`${inventory.reserved} + ${item.quantity}`,
        updatedAt: new Date(),
      })
      .where(
        and(
          sql`${inventory.variantId} = ${item.variantId}`,
          sql`(${inventory.onHand} - ${inventory.reserved}) >= ${item.quantity}`,
        ),
      )
      .returning({ variantId: inventory.variantId });

    if (updated.length === 0) {
      throw AppError.insufficientStock(
        "One or more items just went out of stock. Please review your cart.",
      );
    }

    await tx.insert(inventoryMovements).values({
      variantId: item.variantId,
      deltaOnHand: 0,
      deltaReserved: item.quantity,
      reason: "order_reserved",
      orderId: meta.orderId,
      actorUserId: meta.actorUserId ?? null,
      note: meta.note ?? null,
    });
  }
}

export async function commitReservedStock(
  tx: DbTransaction,
  items: InventoryLineDelta[],
  meta: {
    orderId: string;
    actorUserId?: string | null;
    note?: string;
  },
): Promise<void> {
  const ordered = sortByVariantId(items);
  for (const item of ordered) {
    const updated = await tx
      .update(inventory)
      .set({
        onHand: sql`${inventory.onHand} - ${item.quantity}`,
        reserved: sql`${inventory.reserved} - ${item.quantity}`,
        updatedAt: new Date(),
      })
      .where(
        and(
          sql`${inventory.variantId} = ${item.variantId}`,
          gte(inventory.reserved, item.quantity),
          gte(inventory.onHand, item.quantity),
        ),
      )
      .returning({ variantId: inventory.variantId });

    if (updated.length === 0) {
      throw AppError.conflict(
        "Reserved stock was unavailable to commit for this order.",
      );
    }

    await tx.insert(inventoryMovements).values({
      variantId: item.variantId,
      deltaOnHand: -item.quantity,
      deltaReserved: -item.quantity,
      reason: "order_committed",
      orderId: meta.orderId,
      actorUserId: meta.actorUserId ?? null,
      note: meta.note ?? null,
    });
  }
}

export async function releaseReservedStock(
  tx: DbTransaction,
  items: InventoryLineDelta[],
  meta: {
    orderId: string;
    actorUserId?: string | null;
    note?: string;
  },
): Promise<void> {
  const ordered = sortByVariantId(items);
  for (const item of ordered) {
    const updated = await tx
      .update(inventory)
      .set({
        reserved: sql`${inventory.reserved} - ${item.quantity}`,
        updatedAt: new Date(),
      })
      .where(
        and(
          sql`${inventory.variantId} = ${item.variantId}`,
          gte(inventory.reserved, item.quantity),
        ),
      )
      .returning({ variantId: inventory.variantId });

    if (updated.length === 0) {
      continue;
    }

    await tx.insert(inventoryMovements).values({
      variantId: item.variantId,
      deltaOnHand: 0,
      deltaReserved: -item.quantity,
      reason: "order_released",
      orderId: meta.orderId,
      actorUserId: meta.actorUserId ?? null,
      note: meta.note ?? null,
    });
  }
}

export async function restoreCommittedStock(
  tx: DbTransaction,
  items: InventoryLineDelta[],
  meta: {
    orderId: string;
    actorUserId?: string | null;
    reason: "order_cancelled" | "return";
    note?: string;
  },
): Promise<void> {
  const ordered = sortByVariantId(items);
  for (const item of ordered) {
    await tx
      .update(inventory)
      .set({
        onHand: sql`${inventory.onHand} + ${item.quantity}`,
        updatedAt: new Date(),
      })
      .where(sql`${inventory.variantId} = ${item.variantId}`);

    await tx.insert(inventoryMovements).values({
      variantId: item.variantId,
      deltaOnHand: item.quantity,
      deltaReserved: 0,
      reason: meta.reason,
      orderId: meta.orderId,
      actorUserId: meta.actorUserId ?? null,
      note: meta.note ?? null,
    });
  }
}

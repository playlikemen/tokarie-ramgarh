import { desc, sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { productVariants } from "./catalog";
import { inventoryReasonEnum } from "./enums";
import { orders } from "./orders";

export const inventory = pgTable(
  "inventory",
  {
    variantId: uuid("variant_id")
      .primaryKey()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    onHand: integer("on_hand").notNull().default(0),
    reserved: integer("reserved").notNull().default(0),
    lowStockThreshold: integer("low_stock_threshold").notNull().default(5),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check("inventory_on_hand_non_neg", sql`${t.onHand} >= 0`),
    check("inventory_reserved_non_neg", sql`${t.reserved} >= 0`),
    check("inventory_reserved_lte_on_hand", sql`${t.reserved} <= ${t.onHand}`),
  ],
);

export const inventoryMovements = pgTable(
  "inventory_movements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    deltaOnHand: integer("delta_on_hand").notNull().default(0),
    deltaReserved: integer("delta_reserved").notNull().default(0),
    reason: inventoryReasonEnum("reason").notNull(),
    orderId: uuid("order_id").references(() => orders.id, {
      onDelete: "set null",
    }),
    actorUserId: uuid("actor_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("inventory_movements_variant_created_desc_idx").on(
      t.variantId,
      desc(t.createdAt),
    ),
  ],
);

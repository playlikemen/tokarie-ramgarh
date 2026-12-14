import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  char,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { localityTypeEnum } from "./enums";

export const localities = pgTable(
  "localities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    type: localityTypeEnum("type").notNull(),
    parentId: uuid("parent_id").references((): AnyPgColumn => localities.id, {
      onDelete: "set null",
    }),
    district: text("district").notNull().default("Ramgarh"),
    pincodes: text("pincodes")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("localities_parent_sort_idx").on(t.parentId, t.sortOrder)],
);

export const deliveryZones = pgTable("delivery_zones", {
  id: uuid("id").defaultRandom().primaryKey(),
  pincode: char("pincode", { length: 6 }).notNull().unique(),
  localityId: uuid("locality_id").references(() => localities.id, {
    onDelete: "set null",
  }),
  areaName: text("area_name"),
  district: text("district").notNull().default("Ramgarh"),
  state: text("state").notNull().default("Jharkhand"),
  isServiceable: boolean("is_serviceable").notNull().default(true),
  codAvailable: boolean("cod_available").notNull().default(true),
  etaMinDays: integer("eta_min_days").notNull().default(2),
  etaMaxDays: integer("eta_max_days").notNull().default(5),
  shippingFeePaise: integer("shipping_fee_paise"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

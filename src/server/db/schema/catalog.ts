import { desc, sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  char,
  check,
  customType,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import {
  productStatusEnum,
  sellerStatusEnum,
  slugEntityTypeEnum,
  submissionStatusEnum,
  verificationStatusEnum,
} from "./enums";
import { localities } from "./geo";

const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    parentId: uuid("parent_id").references((): AnyPgColumn => categories.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description"),
    imageUrl: text("image_url"),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("categories_parent_sort_idx").on(t.parentId, t.sortOrder)],
);

export const sellers = pgTable(
  "sellers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    businessName: text("business_name").notNull(),
    contactPerson: text("contact_person").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    description: text("description"),
    story: text("story"),
    addressLine: text("address_line"),
    localityId: uuid("locality_id").references(() => localities.id, {
      onDelete: "set null",
    }),
    pincode: char("pincode", { length: 6 }),
    profileImageUrl: text("profile_image_url"),
    logoUrl: text("logo_url"),
    status: sellerStatusEnum("status").notNull().default("pending"),
    verification: verificationStatusEnum("verification")
      .notNull()
      .default("unverified"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    isFeatured: boolean("is_featured").notNull().default(false),
    isDemo: boolean("is_demo").notNull().default(false),
    userId: uuid("user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("sellers_status_idx").on(t.status),
    index("sellers_locality_idx").on(t.localityId),
  ],
);

export const sellerSubmissions = pgTable("seller_submissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  businessName: text("business_name").notNull(),
  contactPerson: text("contact_person").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  localityText: text("locality_text").notNull(),
  localityId: uuid("locality_id").references(() => localities.id, {
    onDelete: "set null",
  }),
  pincode: char("pincode", { length: 6 }),
  sellerCategory: text("seller_category"),
  registrationNumber: text("registration_number"),
  certificationType: text("certification_type"),
  certificationNumber: text("certification_number"),
  productSummary: text("product_summary").notNull(),
  categoryHint: text("category_hint"),
  message: text("message"),
  imageUrls: text("image_urls")
    .array()
    .notNull()
    .default(sql`'{}'::text[]`),
  status: submissionStatusEnum("status").notNull().default("pending"),
  reviewedBy: uuid("reviewed_by").references(() => user.id, {
    onDelete: "set null",
  }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  reviewNotes: text("review_notes"),
  createdSellerId: uuid("created_seller_id").references(() => sellers.id, {
    onDelete: "set null",
  }),
  submitterIpHash: text("submitter_ip_hash"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export interface ProductSpecification {
  label: string;
  value: string;
}

export interface ExternalBuyLink {
  platform: string;
  url: string;
}

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    shortDescription: text("short_description"),
    description: text("description").notNull().default(""),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => sellers.id, { onDelete: "restrict" }),
    status: productStatusEnum("status").notNull().default("draft"),
    isFeatured: boolean("is_featured").notNull().default(false),
    isBestseller: boolean("is_bestseller").notNull().default(false),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    originLocalityId: uuid("origin_locality_id").references(
      () => localities.id,
      { onDelete: "set null" },
    ),
    originNote: text("origin_note"),
    specifications: jsonb("specifications")
      .$type<ProductSpecification[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    externalLinks: jsonb("external_links")
      .$type<ExternalBuyLink[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    minPricePaise: integer("min_price_paise").notNull().default(0),
    maxMrpPaise: integer("max_mrp_paise").notNull().default(0),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    ratingAvg: numeric("rating_avg", { precision: 2, scale: 1 })
      .notNull()
      .default("0.0"),
    ratingCount: integer("rating_count").notNull().default(0),
    soldCount: integer("sold_count").notNull().default(0),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    isDemo: boolean("is_demo").notNull().default(false),
    searchVector: tsvector("search_vector"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("products_search_vector_gin_idx").using("gin", t.searchVector),
    index("products_name_trgm_gin_idx").using(
      "gin",
      t.name.op("gin_trgm_ops"),
    ),
    index("products_category_status_idx").on(t.categoryId, t.status),
    index("products_seller_status_idx").on(t.sellerId, t.status),
    index("products_featured_active_idx")
      .on(t.isFeatured)
      .where(sql`${t.status} = 'active'`),
    index("products_created_at_desc_idx").on(desc(t.createdAt)),
  ],
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    sku: text("sku").notNull().unique(),
    name: text("name").notNull(),
    optionValues: jsonb("option_values")
      .$type<Record<string, string>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    mrpPaise: integer("mrp_paise").notNull(),
    pricePaise: integer("price_paise").notNull(),
    weightGrams: integer("weight_grams"),
    lengthMm: integer("length_mm"),
    widthMm: integer("width_mm"),
    heightMm: integer("height_mm"),
    isDefault: boolean("is_default").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("product_variants_product_sort_idx").on(t.productId, t.sortOrder),
    check("product_variants_price_positive", sql`${t.pricePaise} > 0`),
    check(
      "product_variants_price_lte_mrp",
      sql`${t.pricePaise} <= ${t.mrpPaise}`,
    ),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    alt: text("alt").notNull(),
    width: integer("width"),
    height: integer("height"),
    sortOrder: integer("sort_order").notNull().default(0),
    isPlaceholder: boolean("is_placeholder").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("product_images_product_sort_idx").on(t.productId, t.sortOrder),
  ],
);

export const slugRedirects = pgTable(
  "slug_redirects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    oldSlug: text("old_slug").notNull(),
    entityType: slugEntityTypeEnum("entity_type").notNull(),
    entityId: uuid("entity_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("slug_redirects_type_slug_uidx").on(t.entityType, t.oldSlug),
  ],
);

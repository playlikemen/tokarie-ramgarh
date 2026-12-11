import { z } from "zod";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const skuRegex = /^[A-Za-z0-9._-]+$/;

export const ADMIN_PRODUCT_SORTS = [
  "created_at",
  "name",
  "price",
  "stock",
  "sold_count",
  "updated_at",
] as const;

export type AdminProductSort = (typeof ADMIN_PRODUCT_SORTS)[number];

export const ADMIN_PRODUCT_STOCK_STATES = [
  "all",
  "in_stock",
  "low_stock",
  "out_of_stock",
] as const;

export type AdminProductStockState = (typeof ADMIN_PRODUCT_STOCK_STATES)[number];

const optTrimmedString = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((val) => {
    const raw = Array.isArray(val) ? val[0] : val;
    if (typeof raw !== "string") return undefined;
    const trimmed = raw.trim();
    return trimmed === "" ? undefined : trimmed;
  });

const optUuidOrAll = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((val) => {
    const raw = Array.isArray(val) ? val[0] : val;
    if (typeof raw !== "string") return undefined;
    const trimmed = raw.trim();
    if (!trimmed || trimmed === "all") return undefined;
    return z.string().uuid().safeParse(trimmed).success ? trimmed : undefined;
  });

const optTriFlag = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((val): "all" | "yes" | "no" => {
    const raw = Array.isArray(val) ? val[0] : val;
    if (raw === "yes" || raw === "no") return raw;
    return "all";
  });

export const adminProductListFilterSchema = z.object({
  q: optTrimmedString,
  status: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val): "all" | "draft" | "active" | "archived" => {
      const raw = Array.isArray(val) ? val[0] : val;
      if (raw === "draft" || raw === "active" || raw === "archived") {
        return raw;
      }
      return "all";
    }),
  categoryId: optUuidOrAll,
  sellerId: optUuidOrAll,
  stockState: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val): AdminProductStockState => {
      const raw = Array.isArray(val) ? val[0] : val;
      if (
        raw === "in_stock" ||
        raw === "low_stock" ||
        raw === "out_of_stock"
      ) {
        return raw;
      }
      return "all";
    }),
  featured: optTriFlag,
  bestseller: optTriFlag,
  demo: optTriFlag,
  sort: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val): AdminProductSort => {
      const raw = Array.isArray(val) ? val[0] : val;
      if (raw && (ADMIN_PRODUCT_SORTS as readonly string[]).includes(raw)) {
        return raw as AdminProductSort;
      }
      return "created_at";
    }),
  sortDir: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val): "asc" | "desc" => {
      const raw = Array.isArray(val) ? val[0] : val;
      return raw === "asc" ? "asc" : "desc";
    }),
  page: z
    .union([z.string(), z.number(), z.array(z.string())])
    .optional()
    .transform((val) => {
      const raw = Array.isArray(val) ? val[0] : val;
      const num = typeof raw === "number" ? raw : Number(raw);
      return Number.isFinite(num) && num >= 1 ? Math.floor(num) : 1;
    }),
  pageSize: z
    .union([z.string(), z.number(), z.array(z.string())])
    .optional()
    .transform((val): 20 | 50 | 100 => {
      const raw = Array.isArray(val) ? val[0] : val;
      const num = typeof raw === "number" ? raw : Number(raw);
      if (num === 50) return 50;
      if (num === 100) return 100;
      return 20;
    }),
});

export type AdminProductListFilter = z.infer<
  typeof adminProductListFilterSchema
>;

export function parseAdminProductFilters(
  raw: Record<string, string | string[] | undefined>,
): AdminProductListFilter {
  return adminProductListFilterSchema.parse(raw);
}

export const productVariantInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    sku: z
      .string()
      .trim()
      .min(2, "SKU must be at least 2 characters.")
      .max(64, "SKU must be 64 characters or less.")
      .regex(
        skuRegex,
        "SKU may only contain letters, numbers, dots, underscores, and hyphens.",
      ),
    name: z
      .string()
      .trim()
      .min(1, "Variant name is required.")
      .max(120, "Variant name must be 120 characters or less."),
    optionValues: z
      .record(
        z.string().trim().min(1, "Option key cannot be empty."),
        z.string().trim().min(1, "Option value cannot be empty."),
      )
      .default({}),
    mrpPaise: z
      .number()
      .int("MRP must be integer paise.")
      .positive("MRP must be greater than ₹0."),
    pricePaise: z
      .number()
      .int("Selling price must be integer paise.")
      .positive("Selling price must be greater than ₹0."),
    weightGrams: z.number().int().nonnegative().nullable().optional(),
    lengthMm: z.number().int().nonnegative().nullable().optional(),
    widthMm: z.number().int().nonnegative().nullable().optional(),
    heightMm: z.number().int().nonnegative().nullable().optional(),
    isDefault: z.boolean().default(false),
    isActive: z.boolean().default(true),
    initialOnHand: z.number().int().min(0).max(1_000_000).optional(),
    lowStockThreshold: z.number().int().min(0).max(10_000).optional(),
  })
  .strict()
  .refine((v) => v.pricePaise <= v.mrpPaise, {
    message: "Selling price cannot exceed MRP.",
    path: ["pricePaise"],
  });

export type ProductVariantInput = z.infer<typeof productVariantInputSchema>;

export const productImageInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    url: z
      .string()
      .trim()
      .min(1, "Image URL is required.")
      .max(1000)
      .refine(
        (u) =>
          u.startsWith("/") ||
          u.startsWith("https://") ||
          u.startsWith("http://"),
        "Image URL must be a valid path or HTTP(S) URL.",
      ),
    alt: z
      .string()
      .trim()
      .min(1, "Alt text is required on every image.")
      .max(200, "Alt text must be 200 characters or less."),
    width: z.number().int().positive().nullable().optional(),
    height: z.number().int().positive().nullable().optional(),
    isPlaceholder: z.boolean().default(false),
  })
  .strict();

export type ProductImageInput = z.infer<typeof productImageInputSchema>;

export const productSpecificationInputSchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(1, "Specification label is required.")
      .max(100),
    value: z
      .string()
      .trim()
      .min(1, "Specification value is required.")
      .max(300),
  })
  .strict();

export const externalBuyLinkInputSchema = z
  .object({
    platform: z
      .string()
      .trim()
      .min(1, "Marketplace or platform name is required.")
      .max(60, "Platform name must be 60 characters or less."),
    url: z
      .string()
      .trim()
      .min(1, "Product URL is required.")
      .max(1000, "URL must be 1000 characters or less.")
      .refine((raw) => {
        try {
          const parsed = new URL(raw);
          return parsed.protocol === "https:" || parsed.protocol === "http:";
        } catch {
          return false;
        }
      }, "Enter a valid http:// or https:// product URL."),
  })
  .strict();

export type ExternalBuyLinkInput = z.infer<typeof externalBuyLinkInputSchema>;

export const createProductSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Product name must be at least 2 characters.")
      .max(180, "Product name must be 180 characters or less."),
    slug: z
      .string()
      .trim()
      .min(2, "Slug must be at least 2 characters.")
      .max(180, "Slug must be 180 characters or less.")
      .regex(
        slugRegex,
        "Slug must be lowercase letters, numbers, and hyphens only.",
      ),
    shortDescription: z.string().trim().max(300).nullable().optional(),
    description: z.string().max(20000).default(""),
    categoryId: z.string().uuid("Select a valid category."),
    sellerId: z.string().uuid("Select a valid seller."),
    status: z.enum(["draft", "active", "archived"]).default("draft"),
    isFeatured: z.boolean().default(false),
    isBestseller: z.boolean().default(false),
    isDemo: z.boolean().default(false),
    tags: z
      .array(z.string().trim().min(1).max(40))
      .max(25, "Maximum 25 tags allowed.")
      .default([]),
    originLocalityId: z.string().uuid().nullable().optional(),
    originNote: z.string().trim().max(400).nullable().optional(),
    specifications: z.array(productSpecificationInputSchema).max(40).default([]),
    externalLinks: z.array(externalBuyLinkInputSchema).max(15).optional(),
    seoTitle: z.string().trim().max(120).nullable().optional(),
    seoDescription: z.string().trim().max(320).nullable().optional(),
    variants: z
      .array(productVariantInputSchema)
      .min(1, "At least one product variant is required.")
      .max(50, "Maximum 50 variants per product."),
    images: z
      .array(productImageInputSchema)
      .max(20, "Maximum 20 images per product.")
      .default([]),
  })
  .strict()
  .superRefine((data, ctx) => {
    const seenSkus = new Set<string>();
    data.variants.forEach((v, idx) => {
      const normalized = v.sku.trim().toLowerCase();
      if (seenSkus.has(normalized)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate SKU "${v.sku}" in variants.`,
          path: ["variants", idx, "sku"],
        });
      }
      seenSkus.add(normalized);
    });

    if (!data.variants.some((v) => v.isActive)) {
      ctx.addIssue({
        code: "custom",
        message: "At least one variant must be active.",
        path: ["variants"],
      });
    }
  });

export type CreateProductInput = z.infer<typeof createProductSchema>;

export const updateProductSchema = createProductSchema.safeExtend({
  id: z.string().uuid("Invalid product identifier."),
});

export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const productIdSchema = z
  .object({
    id: z.string().uuid("Invalid product identifier."),
  })
  .strict();

export const restoreProductSchema = z
  .object({
    id: z.string().uuid("Invalid product identifier."),
    status: z.enum(["draft", "active"]).default("draft"),
  })
  .strict();

export const bulkProductsSchema = z
  .object({
    ids: z
      .array(z.string().uuid("Invalid product identifier."))
      .min(1, "Select at least one product.")
      .max(100),
    action: z.enum([
      "publish",
      "archive",
      "feature",
      "unfeature",
      "setCategory",
    ]),
    categoryId: z.string().uuid("Select a target category.").optional(),
  })
  .strict()
  .refine(
    (d) => d.action !== "setCategory" || Boolean(d.categoryId),
    "Select a category when applying bulk category change.",
  );

export type BulkProductsInput = z.infer<typeof bulkProductsSchema>;

export const createCategorySchema = z
  .object({
    parentId: z.string().uuid().nullable().optional(),
    name: z
      .string()
      .trim()
      .min(2, "Category name must be at least 2 characters.")
      .max(120),
    slug: z
      .string()
      .trim()
      .min(2, "Slug must be at least 2 characters.")
      .max(120)
      .regex(
        slugRegex,
        "Slug must be lowercase letters, numbers, and hyphens only.",
      ),
    description: z.string().trim().max(1000).nullable().optional(),
    imageUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (u) =>
          u === "" ||
          u.startsWith("/") ||
          u.startsWith("https://") ||
          u.startsWith("http://"),
        "Image URL must be a valid path or HTTP(S) URL.",
      )
      .nullable()
      .optional(),
    isActive: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(10_000).default(0),
    seoTitle: z.string().trim().max(120).nullable().optional(),
    seoDescription: z.string().trim().max(320).nullable().optional(),
  })
  .strict();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export const updateCategorySchema = createCategorySchema.safeExtend({
  id: z.string().uuid("Invalid category identifier."),
});

export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;

export const categoryIdSchema = z
  .object({
    id: z.string().uuid("Invalid category identifier."),
  })
  .strict();

export const toggleCategorySchema = z
  .object({
    id: z.string().uuid("Invalid category identifier."),
    isActive: z.boolean(),
  })
  .strict();

export const reorderCategorySchema = z
  .object({
    id: z.string().uuid("Invalid category identifier."),
    direction: z.enum(["up", "down"]),
  })
  .strict();

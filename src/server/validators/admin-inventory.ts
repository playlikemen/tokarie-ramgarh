import { z } from "zod";

export const ADMIN_INVENTORY_STATUS_FILTERS = [
  "all",
  "low",
  "out",
  "in_stock",
] as const;

export type AdminInventoryStatusFilter =
  (typeof ADMIN_INVENTORY_STATUS_FILTERS)[number];

export const ADMIN_INVENTORY_SORTS = [
  "available",
  "on_hand",
  "reserved",
  "sku",
  "product",
  "updated_at",
] as const;

export type AdminInventorySort = (typeof ADMIN_INVENTORY_SORTS)[number];

const optTrimmedString = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((val) => {
    const raw = Array.isArray(val) ? val[0] : val;
    if (typeof raw !== "string") return undefined;
    const trimmed = raw.trim();
    return trimmed === "" ? undefined : trimmed;
  });

export const adminInventoryFilterSchema = z.object({
  q: optTrimmedString,
  status: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val): AdminInventoryStatusFilter => {
      const raw = Array.isArray(val) ? val[0] : val;
      if (raw === "low" || raw === "out" || raw === "in_stock") {
        return raw;
      }
      return "all";
    }),
  sort: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val): AdminInventorySort => {
      const raw = Array.isArray(val) ? val[0] : val;
      if (raw && (ADMIN_INVENTORY_SORTS as readonly string[]).includes(raw)) {
        return raw as AdminInventorySort;
      }
      return "available";
    }),
  sortDir: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val): "asc" | "desc" => {
      const raw = Array.isArray(val) ? val[0] : val;
      return raw === "desc" ? "desc" : "asc";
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

export type AdminInventoryFilter = z.infer<typeof adminInventoryFilterSchema>;

export function parseAdminInventoryFilters(
  raw: Record<string, string | string[] | undefined>,
): AdminInventoryFilter {
  return adminInventoryFilterSchema.parse(raw);
}

export const ADJUSTMENT_REASONS = [
  "restock",
  "adjustment",
  "damage",
  "initial",
] as const;

export type AdjustmentReason = (typeof ADJUSTMENT_REASONS)[number];

export const adjustInventorySchema = z
  .object({
    variantId: z.string().uuid("Invalid product variant."),
    mode: z.enum(["delta", "set"]),
    amount: z
      .number()
      .int("Quantity must be a whole number.")
      .min(-1_000_000)
      .max(1_000_000),
    reason: z.enum(ADJUSTMENT_REASONS),
    note: z
      .string()
      .trim()
      .min(3, "Please provide a brief adjustment note (at least 3 characters).")
      .max(500, "Note must be 500 characters or less."),
    lowStockThreshold: z
      .number()
      .int("Threshold must be a whole number.")
      .min(0, "Threshold cannot be negative.")
      .max(10_000)
      .optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.mode === "set" && data.amount < 0) {
      ctx.addIssue({
        code: "custom",
        message: "Stock on hand cannot be negative.",
        path: ["amount"],
      });
    }
    if (
      data.mode === "delta" &&
      data.amount === 0 &&
      data.lowStockThreshold === undefined
    ) {
      ctx.addIssue({
        code: "custom",
        message: "Adjustment delta cannot be 0.",
        path: ["amount"],
      });
    }
  });

export type AdjustInventoryInput = z.infer<typeof adjustInventorySchema>;

export const variantMovementsQuerySchema = z
  .object({
    variantId: z.string().uuid("Invalid product variant."),
    limit: z.number().int().min(1).max(100).default(30),
  })
  .strict();

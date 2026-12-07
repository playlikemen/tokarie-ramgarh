import { z } from "zod";

export const CUSTOMER_SORT_VALUES = [
  "createdAt",
  "name",
  "orderCount",
  "totalSpendPaise",
  "lastOrderAt",
] as const;

export const adminCustomerListQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    status: z.enum(["active", "suspended", "all"]).optional().default("all"),
    sort: z.enum(CUSTOMER_SORT_VALUES).optional().default("createdAt"),
    sortDir: z.enum(["asc", "desc"]).optional().default("desc"),
    page: z.coerce.number().int().min(1).optional().default(1),
    pageSize: z.coerce
      .number()
      .int()
      .refine((v) => v === 20 || v === 50 || v === 100, {
        message: "Page size must be 20, 50, or 100.",
      })
      .optional()
      .default(20),
  })
  .strict();

export const setCustomerStatusSchema = z
  .object({
    customerId: z.string().uuid("Invalid customer identifier."),
    status: z.enum(["active", "suspended"]),
    reason: z
      .string()
      .trim()
      .max(500, "Reason must be 500 characters or less.")
      .optional(),
  })
  .strict();

export const generateCustomerResetLinkSchema = z
  .object({
    customerId: z.string().uuid("Invalid customer identifier."),
  })
  .strict();

export type AdminCustomerListQuery = z.infer<
  typeof adminCustomerListQuerySchema
>;
export type SetCustomerStatusInput = z.infer<typeof setCustomerStatusSchema>;
export type GenerateCustomerResetLinkInput = z.infer<
  typeof generateCustomerResetLinkSchema
>;

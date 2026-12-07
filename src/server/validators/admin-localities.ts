import { z } from "zod";

export const localityTypeSchema = z.enum([
  "block",
  "town",
  "village",
  "locality",
]);

export const pincodeValueSchema = z
  .string()
  .trim()
  .regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit Indian PIN code.");

const optionalSlugSchema = z
  .string()
  .trim()
  .max(160, "Slug is too long.")
  .refine(
    (val) => val === "" || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(val),
    "Slug must contain only lowercase letters, numbers, and hyphens.",
  )
  .optional()
  .default("");

export const createLocalitySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Locality name must be at least 2 characters.")
      .max(120, "Locality name is too long."),
    slug: optionalSlugSchema,
    type: localityTypeSchema,
    parentId: z
      .string()
      .uuid("Invalid parent locality.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    district: z
      .string()
      .trim()
      .min(2, "District name is required.")
      .max(80)
      .default("Ramgarh"),
    pincodes: z
      .array(pincodeValueSchema)
      .max(50, "Maximum 50 PIN codes per locality.")
      .default([]),
    description: z
      .string()
      .trim()
      .max(1000, "Description must be 1000 characters or less.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    isActive: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(10000).default(0),
    isDemo: z.boolean().default(false),
  })
  .strict();

export const updateLocalitySchema = createLocalitySchema
  .extend({
    id: z.string().uuid("Invalid locality ID."),
    slug: z
      .string()
      .trim()
      .min(2, "Slug must be at least 2 characters.")
      .max(160, "Slug is too long.")
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug must contain only lowercase letters, numbers, and hyphens.",
      ),
  })
  .strict();

export const deleteLocalitySchema = z
  .object({
    id: z.string().uuid("Invalid locality ID."),
  })
  .strict();

export const deliveryZoneUpsertSchema = z
  .object({
    id: z.string().uuid("Invalid delivery zone ID.").optional(),
    pincode: pincodeValueSchema,
    localityId: z
      .string()
      .uuid("Invalid locality selection.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    isServiceable: z.boolean().default(true),
    codAvailable: z.boolean().default(true),
    etaMinDays: z.number().int().min(0).max(60).default(2),
    etaMaxDays: z.number().int().min(0).max(60).default(5),
    shippingFeePaise: z
      .number()
      .int()
      .min(0, "Shipping fee cannot be negative.")
      .max(500000, "Shipping fee is unusually large.")
      .nullable()
      .optional(),
    notes: z
      .string()
      .trim()
      .max(400, "Notes must be 400 characters or less.")
      .optional()
      .or(z.literal(""))
      .nullable(),
  })
  .strict()
  .refine((d) => d.etaMaxDays >= d.etaMinDays, {
    message: "Maximum ETA days must be greater than or equal to minimum ETA days.",
    path: ["etaMaxDays"],
  });

export const deleteDeliveryZoneSchema = z
  .object({
    id: z.string().uuid("Invalid delivery zone ID."),
  })
  .strict();

export const bulkImportZonesSchema = z
  .object({
    csv: z
      .string()
      .trim()
      .min(1, "Paste or upload CSV content to import.")
      .max(200_000, "CSV payload is too large."),
  })
  .strict();

export type CreateLocalityInput = z.infer<typeof createLocalitySchema>;
export type UpdateLocalityInput = z.infer<typeof updateLocalitySchema>;
export type DeliveryZoneUpsertInput = z.infer<typeof deliveryZoneUpsertSchema>;
export type BulkImportZonesInput = z.infer<typeof bulkImportZonesSchema>;

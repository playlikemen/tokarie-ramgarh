import { z } from "zod";

const optionalNullableDateTimeString = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null))
  .refine((v) => v === null || !Number.isNaN(Date.parse(v)), {
    message: "Enter a valid date and time.",
  });

const couponBaseFields = {
  code: z
    .string()
    .trim()
    .min(3, "Coupon code must be at least 3 characters.")
    .max(40, "Coupon code must be 40 characters or less.")
    .regex(
      /^[A-Za-z0-9_-]+$/,
      "Coupon code can only use letters, numbers, hyphens, and underscores.",
    )
    .transform((v) => v.toUpperCase()),
  description: z
    .string()
    .trim()
    .max(300, "Description must be 300 characters or less.")
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  type: z.enum(["percentage", "fixed"]),
  value: z
    .number()
    .int("Discount value must be a whole integer.")
    .min(1, "Discount value must be greater than zero."),
  minOrderPaise: z
    .number()
    .int("Minimum order must be whole paise.")
    .min(0, "Minimum order cannot be negative.")
    .default(0),
  maxDiscountPaise: z
    .number()
    .int("Max discount must be whole paise.")
    .min(1, "Max discount cap must be greater than zero.")
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  startsAt: optionalNullableDateTimeString,
  endsAt: optionalNullableDateTimeString,
  usageLimit: z
    .number()
    .int("Usage limit must be a whole number.")
    .min(1, "Usage limit must be at least 1.")
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  perCustomerLimit: z
    .number()
    .int("Per-customer limit must be a whole number.")
    .min(1, "Per-customer limit must be at least 1.")
    .nullable()
    .optional()
    .transform((v) => v ?? null),
  firstOrderOnly: z.boolean().default(false),
  scope: z.enum(["all", "products", "categories"]).default("all"),
  productIds: z.array(z.string().uuid("Invalid product ID.")).default([]),
  categoryIds: z.array(z.string().uuid("Invalid category ID.")).default([]),
  isActive: z.boolean().default(true),
};

function validateCouponRules(
  data: {
    type: "percentage" | "fixed";
    value: number;
    maxDiscountPaise: number | null;
    startsAt: string | null;
    endsAt: string | null;
    scope: "all" | "products" | "categories";
    productIds: string[];
    categoryIds: string[];
  },
  ctx: z.RefinementCtx,
) {
  if (data.type === "percentage" && data.value > 100) {
    ctx.addIssue({
      code: "custom",
      path: ["value"],
      message: "Percentage discount cannot exceed 100%.",
    });
  }
  if (data.type === "fixed" && data.maxDiscountPaise !== null) {
    ctx.addIssue({
      code: "custom",
      path: ["maxDiscountPaise"],
      message: "Max discount cap applies to percentage coupons only.",
    });
  }
  if (data.startsAt && data.endsAt) {
    const startMs = Date.parse(data.startsAt);
    const endMs = Date.parse(data.endsAt);
    if (endMs <= startMs) {
      ctx.addIssue({
        code: "custom",
        path: ["endsAt"],
        message: "End date must be after the start date.",
      });
    }
  }
  if (data.scope === "products" && data.productIds.length === 0) {
    ctx.addIssue({
      code: "custom",
      path: ["productIds"],
      message: "Select at least one product for product-scoped coupons.",
    });
  }
  if (data.scope === "categories" && data.categoryIds.length === 0) {
    ctx.addIssue({
      code: "custom",
      path: ["categoryIds"],
      message: "Select at least one category for category-scoped coupons.",
    });
  }
}

export const createCouponSchema = z
  .object(couponBaseFields)
  .strict()
  .superRefine(validateCouponRules);

export const updateCouponSchema = z
  .object({
    id: z.string().uuid("Invalid coupon identifier."),
    ...couponBaseFields,
  })
  .strict()
  .superRefine(validateCouponRules);

export const toggleCouponActiveSchema = z
  .object({
    id: z.string().uuid("Invalid coupon identifier."),
    isActive: z.boolean(),
  })
  .strict();

export const deleteCouponSchema = z
  .object({
    id: z.string().uuid("Invalid coupon identifier."),
  })
  .strict();

export type CreateCouponInput = z.infer<typeof createCouponSchema>;
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>;
export type ToggleCouponActiveInput = z.infer<typeof toggleCouponActiveSchema>;
export type DeleteCouponInput = z.infer<typeof deleteCouponSchema>;

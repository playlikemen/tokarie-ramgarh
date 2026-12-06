import { z } from "zod";

export const addToCartSchema = z
  .object({
    variantId: z.string().uuid("Invalid product variant."),
    quantity: z
      .number()
      .int("Quantity must be a whole number.")
      .min(1, "Minimum quantity is 1.")
      .max(20, "Maximum 20 units per item."),
  })
  .strict();

export const updateCartItemSchema = z
  .object({
    variantId: z.string().uuid("Invalid product variant."),
    quantity: z
      .number()
      .int("Quantity must be a whole number.")
      .min(0, "Quantity cannot be negative.")
      .max(20, "Maximum 20 units per item."),
  })
  .strict();

export const removeCartItemSchema = z
  .object({
    variantId: z.string().uuid("Invalid product variant."),
  })
  .strict();

export const applyCouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(2, "Enter a coupon code.")
      .max(40, "Coupon code is too long.")
      .transform((val) => val.toUpperCase()),
  })
  .strict();

export const removeCouponSchema = z.object({}).strict();

export type AddToCartInput = z.infer<typeof addToCartSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
export type RemoveCartItemInput = z.infer<typeof removeCartItemSchema>;
export type ApplyCouponInput = z.infer<typeof applyCouponSchema>;

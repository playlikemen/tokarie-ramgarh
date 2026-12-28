import { z } from "zod";

export const checkoutAddressSchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(1, "Label is required.")
      .max(40, "Label is too long.")
      .default("Home"),
    fullName: z
      .string()
      .trim()
      .min(2, "Recipient name is required.")
      .max(100, "Recipient name is too long."),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
    line1: z
      .string()
      .trim()
      .min(5, "House number / street address is required.")
      .max(200, "Address line 1 is too long."),
    line2: z.string().trim().max(200).optional().or(z.literal("")),
    landmark: z.string().trim().max(150).optional().or(z.literal("")),
    city: z
      .string()
      .trim()
      .min(2, "City / town is required.")
      .max(80, "City name is too long."),
    district: z
      .string()
      .trim()
      .min(2, "District is required.")
      .max(80)
      .default("Ramgarh"),
    state: z
      .string()
      .trim()
      .min(2, "State is required.")
      .max(80)
      .default("Jharkhand"),
    pincode: z
      .string()
      .trim()
      .regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit Indian PIN code."),
    localityId: z.string().uuid().optional().or(z.literal("")).nullable(),
    isDefault: z.boolean().optional().default(false),
  })
  .strict();

export const placeOrderSchema = z
  .object({
    idempotencyKey: z.string().uuid("Invalid checkout session key."),
    addressId: z.string().uuid("Invalid saved address.").optional(),
    newAddress: checkoutAddressSchema.optional(),
    paymentMethod: z.enum(["cod", "razorpay"]),
    couponCode: z
      .string()
      .trim()
      .max(40)
      .transform((val) => val.toUpperCase())
      .optional()
      .nullable(),
    deliveryInstructions: z.string().trim().max(500).optional().nullable(),
    buyNow: z
      .object({
        variantId: z.string().uuid(),
        quantity: z.number().int().min(1).max(20),
      })
      .strict()
      .optional()
      .nullable(),
    expectedTotalPaise: z.number().int().nonnegative().optional(),
  })
  .strict()
  .refine(
    (data) => Boolean(data.addressId) !== Boolean(data.newAddress),
    "Choose a saved address or enter a new shipping address.",
  );

export const verifyRazorpaySchema = z
  .object({
    orderId: z.string().uuid("Invalid order identifier."),
    razorpayOrderId: z.string().min(1),
    razorpayPaymentId: z.string().min(1),
    razorpaySignature: z.string().min(1),
  })
  .strict();

export const orderIdActionSchema = z
  .object({
    orderId: z.string().uuid("Invalid order identifier."),
  })
  .strict();

export type CheckoutAddressInput = z.infer<typeof checkoutAddressSchema>;

export const updateCheckoutAddressSchema = checkoutAddressSchema
  .extend({
    addressId: z.string().uuid("Invalid address identifier."),
  })
  .strict();

export type UpdateCheckoutAddressInput = z.infer<typeof updateCheckoutAddressSchema>;
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;
export type VerifyRazorpayInput = z.infer<typeof verifyRazorpaySchema>;

import { z } from "zod";

export const ORDER_STATUS_VALUES = [
  "placed",
  "confirmed",
  "processing",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancellation_requested",
  "cancelled",
  "return_requested",
  "returned",
  "refund_initiated",
  "refunded",
] as const;

export const ORDER_PAYMENT_STATUS_VALUES = [
  "unpaid",
  "pending",
  "paid",
  "failed",
  "refunded",
  "partially_refunded",
] as const;

export const PAYMENT_METHOD_VALUES = ["cod", "razorpay"] as const;

export const ORDER_SORT_VALUES = [
  "placedAt",
  "totalPaise",
  "orderNumber",
  "status",
] as const;

const optionalDateString = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD.")
  .optional()
  .or(z.literal("").transform(() => undefined));

export const adminOrderListQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    status: z.enum([...ORDER_STATUS_VALUES, "all"]).optional().default("all"),
    paymentStatus: z
      .enum([...ORDER_PAYMENT_STATUS_VALUES, "all"])
      .optional()
      .default("all"),
    paymentMethod: z
      .enum([...PAYMENT_METHOD_VALUES, "all"])
      .optional()
      .default("all"),
    customerId: z.string().uuid().optional(),
    from: optionalDateString,
    to: optionalDateString,
    ids: z.array(z.string().uuid()).max(500).optional(),
    sort: z.enum(ORDER_SORT_VALUES).optional().default("placedAt"),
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

export const NOTE_REQUIRED_STATUSES = new Set<
  (typeof ORDER_STATUS_VALUES)[number]
>(["cancelled", "returned", "refund_initiated"]);

export const transitionAdminOrderStatusSchema = z
  .object({
    orderId: z.string().uuid("Invalid order identifier."),
    toStatus: z.enum(ORDER_STATUS_VALUES),
    note: z.string().trim().max(500).optional(),
    internalNote: z.string().trim().max(500).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      NOTE_REQUIRED_STATUSES.has(data.toStatus) &&
      (!data.note || data.note.trim().length === 0)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["note"],
        message: `A note is required when moving an order to "${data.toStatus.replaceAll("_", " ")}".`,
      });
    }
  });

export const bulkMarkPackedSchema = z
  .object({
    orderIds: z
      .array(z.string().uuid("Invalid order identifier."))
      .min(1, "Select at least one order.")
      .max(100, "Cannot update more than 100 orders at once."),
    note: z.string().trim().max(500).optional(),
  })
  .strict();

const optionalNullableUrl = z
  .string()
  .trim()
  .max(500, "Tracking URL is too long.")
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === "http:" || u.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Tracking URL must start with http:// or https://." },
  )
  .nullable()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : null));

const optionalNullableDate = z
  .string()
  .trim()
  .refine((val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val), {
    message: "Expected delivery date must be YYYY-MM-DD.",
  })
  .nullable()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : null));

const optionalNullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null));

export const updateOrderShippingSchema = z
  .object({
    orderId: z.string().uuid("Invalid order identifier."),
    courierName: optionalNullableText(100),
    trackingNumber: optionalNullableText(120),
    trackingUrl: optionalNullableUrl,
    expectedDeliveryDate: optionalNullableDate,
  })
  .strict();

export const updateOrderNotesSchema = z
  .object({
    orderId: z.string().uuid("Invalid order identifier."),
    internalNotes: optionalNullableText(2000),
    deliveryNotes: optionalNullableText(2000),
  })
  .strict();

export const refundOrderSchema = z
  .object({
    orderId: z.string().uuid("Invalid order identifier."),
    amountPaise: z
      .number()
      .int("Refund amount must be in whole paise.")
      .min(1, "Refund amount must be at least 1 paisa."),
    reason: z
      .string()
      .trim()
      .min(3, "Refund reason must be at least 3 characters.")
      .max(500, "Refund reason must be 500 characters or less."),
  })
  .strict();

export type AdminOrderListQuery = z.infer<typeof adminOrderListQuerySchema>;
export type TransitionAdminOrderStatusInput = z.infer<
  typeof transitionAdminOrderStatusSchema
>;
export type BulkMarkPackedInput = z.infer<typeof bulkMarkPackedSchema>;
export type UpdateOrderShippingInput = z.infer<
  typeof updateOrderShippingSchema
>;
export type UpdateOrderNotesInput = z.infer<typeof updateOrderNotesSchema>;
export const SETTLEMENT_STATUS_VALUES = [
  "unsettled",
  "settled",
  "reconciled",
  "mismatch",
] as const;

export const reconcilePaymentSchema = z
  .object({
    orderId: z.string().uuid("Invalid order identifier."),
    paymentId: z.string().uuid("Invalid payment identifier."),
    utrReference: optionalNullableText(120),
    gatewayMethod: optionalNullableText(40),
    settlementStatus: z.enum(SETTLEMENT_STATUS_VALUES),
    settlementReference: optionalNullableText(120),
    gatewayFeePaise: z.coerce.number().int().min(0).max(10_000_000).optional(),
    reconciliationNotes: optionalNullableText(1000),
  })
  .strict();

export type ReconcilePaymentInput = z.infer<typeof reconcilePaymentSchema>;
export type RefundOrderInput = z.infer<typeof refundOrderSchema>;

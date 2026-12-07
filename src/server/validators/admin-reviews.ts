import { z } from "zod";

export const adminReviewListQuerySchema = z
  .object({
    status: z
      .enum(["pending", "approved", "rejected", "all"])
      .optional()
      .default("pending"),
    q: z.string().trim().max(100).optional(),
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

export const moderateReviewSchema = z
  .object({
    reviewId: z.string().uuid("Invalid review identifier."),
    decision: z.enum(["approved", "rejected"]),
    note: z
      .string()
      .trim()
      .max(500, "Moderation note must be 500 characters or less.")
      .optional(),
  })
  .strict();

export type AdminReviewListQuery = z.infer<typeof adminReviewListQuerySchema>;
export type ModerateReviewInput = z.infer<typeof moderateReviewSchema>;

import { z } from "zod";

export const createReviewSchema = z
  .object({
    productId: z.string().uuid("Invalid product identifier."),
    rating: z
      .number()
      .int("Rating must be a whole number.")
      .min(1, "Select at least 1 star.")
      .max(5, "Rating cannot exceed 5 stars."),
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters.")
      .max(120, "Title must be 120 characters or less."),
    body: z
      .string()
      .trim()
      .min(10, "Review must be at least 10 characters.")
      .max(2000, "Review must be 2000 characters or less."),
  })
  .strict();

export type CreateReviewInput = z.infer<typeof createReviewSchema>;

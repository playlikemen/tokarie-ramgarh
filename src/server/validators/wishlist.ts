import { z } from "zod";

export const toggleWishlistSchema = z
  .object({
    productId: z.string().uuid("Invalid product identifier."),
  })
  .strict();

export type ToggleWishlistInput = z.infer<typeof toggleWishlistSchema>;

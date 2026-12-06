import { z } from "zod";

export const newsletterSubscribeSchema = z
  .object({
    email: z.string().trim().email("Please enter a valid email address."),
  })
  .strict();

export type NewsletterSubscribeInput = z.infer<
  typeof newsletterSubscribeSchema
>;

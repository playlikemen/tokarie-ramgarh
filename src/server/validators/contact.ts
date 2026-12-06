import { z } from "zod";

export const contactFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(100, "Name is too long."),
    email: z.string().trim().email("Enter a valid email address."),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number.")
      .optional()
      .or(z.literal("")),
    subject: z
      .string()
      .trim()
      .min(3, "Subject must be at least 3 characters.")
      .max(150, "Subject is too long."),
    message: z
      .string()
      .trim()
      .min(10, "Message must be at least 10 characters.")
      .max(2000, "Message must be 2000 characters or less."),
    website: z.string().max(200).optional().or(z.literal("")),
  })
  .strict();

export type ContactFormInput = z.infer<typeof contactFormSchema>;

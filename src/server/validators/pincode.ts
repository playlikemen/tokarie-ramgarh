import { z } from "zod";

export const pincodeCheckSchema = z
  .object({
    pincode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Enter a valid 6-digit PIN code."),
  })
  .strict();

export type PincodeCheckInput = z.infer<typeof pincodeCheckSchema>;

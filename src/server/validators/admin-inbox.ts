import { z } from "zod";

export const markInquiryReadSchema = z
  .object({
    id: z.string().uuid(),
  })
  .strict();

export const markAllInquiriesReadSchema = z.object({}).strict();

export const toggleSubscriberStatusSchema = z
  .object({
    id: z.string().uuid(),
    subscribed: z.boolean(),
  })
  .strict();

export type MarkInquiryReadInput = z.infer<typeof markInquiryReadSchema>;
export type ToggleSubscriberStatusInput = z.infer<
  typeof toggleSubscriberStatusSchema
>;

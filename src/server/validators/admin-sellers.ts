import { z } from "zod";

export const sellerStatusSchema = z.enum(["pending", "active", "inactive"]);
export const verificationStatusSchema = z.enum([
  "unverified",
  "verified",
  "rejected",
]);
export const submissionStatusSchema = z.enum([
  "pending",
  "approved",
  "rejected",
]);

const optionalImageUrlSchema = z
  .string()
  .trim()
  .max(500, "Image URL is too long.")
  .refine(
    (val) =>
      val === "" ||
      val.startsWith("/") ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "Enter a relative path (/...) or valid http(s) URL.",
  )
  .nullable()
  .optional();

const optionalSlugSchema = z
  .string()
  .trim()
  .max(160, "Slug is too long.")
  .refine(
    (val) => val === "" || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(val),
    "Slug must contain only lowercase letters, numbers, and hyphens.",
  )
  .optional()
  .default("");

export const sellerSlugSchema = z
  .string()
  .trim()
  .min(2, "Slug must be at least 2 characters.")
  .max(160, "Slug is too long.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must contain only lowercase letters, numbers, and hyphens.",
  );

export const createSellerSchema = z
  .object({
    businessName: z
      .string()
      .trim()
      .min(2, "Business name must be at least 2 characters.")
      .max(150, "Business name is too long."),
    slug: optionalSlugSchema,
    contactPerson: z
      .string()
      .trim()
      .min(2, "Contact person name is required.")
      .max(120, "Contact person name is too long."),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
    email: z
      .string()
      .trim()
      .email("Enter a valid email address.")
      .max(200)
      .optional()
      .or(z.literal(""))
      .nullable(),
    description: z
      .string()
      .trim()
      .max(1000, "Description must be 1000 characters or less.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    story: z
      .string()
      .trim()
      .max(5000, "Story must be 5000 characters or less.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    addressLine: z
      .string()
      .trim()
      .max(500, "Address line must be 500 characters or less.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    localityId: z
      .string()
      .uuid("Invalid locality selection.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    pincode: z
      .string()
      .trim()
      .regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit PIN code.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    profileImageUrl: optionalImageUrlSchema,
    logoUrl: optionalImageUrlSchema,
    status: sellerStatusSchema.default("pending"),
    verification: verificationStatusSchema.default("unverified"),
    isFeatured: z.boolean().default(false),
    isDemo: z.boolean().default(false),
  })
  .strict();

export const updateSellerSchema = createSellerSchema
  .extend({
    id: z.string().uuid("Invalid seller ID."),
    slug: sellerSlugSchema,
  })
  .strict();

export const verifySellerSchema = z
  .object({
    id: z.string().uuid("Invalid seller ID."),
    verification: verificationStatusSchema,
    note: z
      .string()
      .trim()
      .max(500, "Note must be 500 characters or less.")
      .optional()
      .or(z.literal(""))
      .nullable(),
  })
  .strict()
  .refine(
    (data) =>
      data.verification !== "rejected" ||
      Boolean(data.note && data.note.trim().length >= 3),
    {
      message: "Please provide a reason when rejecting verification.",
      path: ["note"],
    },
  );

export const toggleSellerStatusSchema = z
  .object({
    id: z.string().uuid("Invalid seller ID."),
    status: sellerStatusSchema,
  })
  .strict();

export const approveSubmissionSchema = z
  .object({
    id: z.string().uuid("Invalid submission ID."),
    reviewNotes: z
      .string()
      .trim()
      .max(500, "Review notes must be 500 characters or less.")
      .optional()
      .or(z.literal(""))
      .nullable(),
  })
  .strict();

export const rejectSubmissionSchema = z
  .object({
    id: z.string().uuid("Invalid submission ID."),
    reviewNotes: z
      .string()
      .trim()
      .min(3, "Rejection reason is required (at least 3 characters).")
      .max(500, "Review notes must be 500 characters or less."),
  })
  .strict();

export type CreateSellerInput = z.infer<typeof createSellerSchema>;
export type UpdateSellerInput = z.infer<typeof updateSellerSchema>;
export type VerifySellerInput = z.infer<typeof verifySellerSchema>;
export type ToggleSellerStatusInput = z.infer<typeof toggleSellerStatusSchema>;
export type ApproveSubmissionInput = z.infer<typeof approveSubmissionSchema>;
export type RejectSubmissionInput = z.infer<typeof rejectSubmissionSchema>;

import { z } from "zod";

export const SELLER_CATEGORY_VALUES = [
  "SHG",
  "FPO",
  "ARTISAN",
  "MSME",
  "COOPERATIVE",
] as const;

export const CERTIFICATION_TYPE_VALUES = [
  "NONE",
  "FSSAI",
  "GI_CRAFTMARK",
  "HANDLOOM_MARK",
] as const;

export const sellerSubmissionSchema = z
  .object({
    businessName: z
      .string()
      .trim()
      .min(2, "Business name must be at least 2 characters.")
      .max(150, "Business name is too long."),
    contactPerson: z
      .string()
      .trim()
      .min(2, "Contact person name is required.")
      .max(100, "Contact person name is too long."),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
    email: z
      .string()
      .trim()
      .email("Enter a valid email address.")
      .optional()
      .or(z.literal("")),
    sellerCategory: z.enum(SELLER_CATEGORY_VALUES).optional().default("SHG"),
    registrationNumber: z
      .string()
      .trim()
      .max(100, "Registration / Udyam / SHG code is too long.")
      .optional()
      .or(z.literal("")),
    certificationType: z
      .enum(CERTIFICATION_TYPE_VALUES)
      .optional()
      .default("NONE"),
    certificationNumber: z
      .string()
      .trim()
      .max(100, "Certification number is too long.")
      .optional()
      .or(z.literal("")),
    localityText: z
      .string()
      .trim()
      .min(2, "Locality / village / town in Ramgarh is required.")
      .max(150, "Locality name is too long."),
    localityId: z
      .string()
      .uuid("Invalid locality selection.")
      .optional()
      .or(z.literal("")),
    pincode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Enter a valid 6-digit PIN code.")
      .optional()
      .or(z.literal("")),
    productSummary: z
      .string()
      .trim()
      .min(10, "Describe your products in at least 10 characters.")
      .max(500, "Product summary must be 500 characters or less."),
    categoryHint: z
      .string()
      .trim()
      .max(120, "Category suggestion is too long.")
      .optional()
      .or(z.literal("")),
    message: z
      .string()
      .trim()
      .max(1000, "Message must be 1000 characters or less.")
      .optional()
      .or(z.literal("")),
    website: z.string().max(200).optional().or(z.literal("")),
  })
  .strict();

export type SellerSubmissionInput = z.input<typeof sellerSubmissionSchema>;

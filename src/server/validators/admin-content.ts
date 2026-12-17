import { z } from "zod";

export const bannerPlacementSchema = z.enum([
  "hero",
  "promo_strip",
  "category_top",
  "homepage_mid",
]);

const requiredImageUrlSchema = z
  .string()
  .trim()
  .min(1, "Image URL is required.")
  .max(500, "Image URL is too long.")
  .refine(
    (val) =>
      val.startsWith("/") ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "Enter a relative path (/...) or valid http(s) URL.",
  );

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

const optionalHrefSchema = z
  .string()
  .trim()
  .max(300, "Link URL is too long.")
  .refine(
    (val) =>
      val === "" ||
      val.startsWith("/") ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "Enter an internal path (/...) or valid http(s) URL.",
  )
  .nullable()
  .optional();

const optionalDatetimeSchema = z
  .string()
  .trim()
  .refine((val) => val === "" || !Number.isNaN(Date.parse(val)), {
    message: "Enter a valid date/time.",
  })
  .nullable()
  .optional();

export const upsertBannerSchema = z
  .object({
    id: z.string().uuid("Invalid banner ID.").optional(),
    placement: bannerPlacementSchema,
    title: z
      .string()
      .trim()
      .min(2, "Banner title must be at least 2 characters.")
      .max(160, "Banner title is too long."),
    subtitle: z
      .string()
      .trim()
      .max(400, "Subtitle must be 400 characters or less.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    imageUrl: requiredImageUrlSchema,
    mobileImageUrl: optionalImageUrlSchema,
    ctaLabel: z
      .string()
      .trim()
      .max(60, "CTA label is too long.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    ctaHref: optionalHrefSchema,
    startsAt: optionalDatetimeSchema,
    endsAt: optionalDatetimeSchema,
    isActive: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(10000).default(0),
  })
  .strict()
  .refine(
    (d) => {
      if (!d.startsAt || !d.endsAt) return true;
      return new Date(d.endsAt).getTime() > new Date(d.startsAt).getTime();
    },
    {
      message: "End date must be after start date.",
      path: ["endsAt"],
    },
  );

export const deleteBannerSchema = z
  .object({
    id: z.string().uuid("Invalid banner ID."),
  })
  .strict();

export const toggleBannerActiveSchema = z
  .object({
    id: z.string().uuid("Invalid banner ID."),
    isActive: z.boolean(),
  })
  .strict();

export const reorderBannerSchema = z
  .object({
    id: z.string().uuid("Invalid banner ID."),
    direction: z.enum(["up", "down"]),
  })
  .strict();

export const updateContentPageSchema = z
  .object({
    slug: z
      .string()
      .trim()
      .min(1, "Slug is required.")
      .max(80)
      .regex(/^[a-z0-9-]+$/, "Invalid page slug."),
    title: z
      .string()
      .trim()
      .min(2, "Page title is required.")
      .max(160, "Page title is too long."),
    body: z.string().max(50_000, "Content body is too long."),
    seoTitle: z
      .string()
      .trim()
      .max(160, "SEO title must be 160 characters or less.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    seoDescription: z
      .string()
      .trim()
      .max(320, "SEO description must be 320 characters or less.")
      .optional()
      .or(z.literal(""))
      .nullable(),
  })
  .strict();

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

export const upsertCollectionSchema = z
  .object({
    id: z.string().uuid("Invalid collection ID.").optional(),
    title: z
      .string()
      .trim()
      .min(2, "Collection title is required.")
      .max(140, "Collection title is too long."),
    slug: optionalSlugSchema,
    description: z
      .string()
      .trim()
      .max(1000, "Description must be 1000 characters or less.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    imageUrl: optionalImageUrlSchema,
    productIds: z
      .array(z.string().uuid("Invalid product ID."))
      .max(100, "Maximum 100 products per collection.")
      .default([]),
    startsAt: optionalDatetimeSchema,
    endsAt: optionalDatetimeSchema,
    isActive: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(10000).default(0),
  })
  .strict()
  .refine(
    (d) => {
      if (!d.startsAt || !d.endsAt) return true;
      return new Date(d.endsAt).getTime() > new Date(d.startsAt).getTime();
    },
    {
      message: "End date must be after start date.",
      path: ["endsAt"],
    },
  );

export const deleteCollectionSchema = z
  .object({
    id: z.string().uuid("Invalid collection ID."),
  })
  .strict();

export const upsertTestimonialSchema = z
  .object({
    id: z.string().uuid("Invalid testimonial ID.").optional(),
    authorName: z
      .string()
      .trim()
      .min(2, "Author name is required.")
      .max(100, "Author name is too long."),
    authorLocality: z
      .string()
      .trim()
      .max(120, "Location is too long.")
      .optional()
      .or(z.literal(""))
      .nullable(),
    body: z
      .string()
      .trim()
      .min(5, "Testimonial text must be at least 5 characters.")
      .max(1000, "Testimonial text must be 1000 characters or less."),
    isDemo: z.boolean().default(false),
    isActive: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(10000).default(0),
  })
  .strict();

export const deleteTestimonialSchema = z
  .object({
    id: z.string().uuid("Invalid testimonial ID."),
  })
  .strict();

export type UpsertBannerInput = z.infer<typeof upsertBannerSchema>;
export type UpdateContentPageInput = z.infer<typeof updateContentPageSchema>;
export type UpsertCollectionInput = z.infer<typeof upsertCollectionSchema>;
export type UpsertTestimonialInput = z.infer<typeof upsertTestimonialSchema>;

import { z } from "zod";
import { lenientSafeHrefSchema } from "@/server/validators/href";

export const storeSettingsValueSchema = z
  .object({
    name: z.string().min(1).default("Ramgarh की Tokrie"),
    tagline: z.string().min(1).default("Ramgarh ka apna local bazaar."),
    logoUrl: z.string().nullable().optional(),
    supportEmail: z.string().default("support@tokrie.in"),
    supportPhone: z.string().default(""),
    address: z.string().default(""),
    gstin: z.string().optional().default(""),
  })
  .strict();

export const announcementMessageSchema = z
  .object({
    text: z.string().min(1),
    href: lenientSafeHrefSchema.optional(),
  })
  .strict();

export const announcementSettingsValueSchema = z
  .object({
    enabled: z.boolean().default(true),
    messages: z.array(announcementMessageSchema).default([]),
  })
  .strict();

export const homepageSectionConfigSchema = z
  .object({
    key: z.string().min(1),
    enabled: z.boolean().default(true),
    title: z.string().min(1),
    subtitle: z.string().optional(),
    productIds: z.array(z.string()).optional(),
    categoryIds: z.array(z.string()).optional(),
    sellerIds: z.array(z.string()).optional(),
  })
  .strict();

export const homepageSettingsValueSchema = z
  .object({
    hero: z
      .object({
        eyebrow: z.string().default("Ramgarh District Marketplace"),
        title: z
          .string()
          .default("Discover the Taste and Treasures of Ramgarh."),
        subtitle: z
          .string()
          .default(
            "Explore products made, grown, and crafted by local businesses and communities.",
          ),
        primaryCtaLabel: z.string().default("Explore Products"),
        primaryCtaHref: lenientSafeHrefSchema.default("/shop"),
        secondaryCtaLabel: z.string().default("Discover Local Sellers"),
        secondaryCtaHref: lenientSafeHrefSchema.default("/sellers"),
        imageUrl: z
          .string()
          .default("/images/products/hero-bazaar.jpg"),
      })
      .strict(),
    sections: z.array(homepageSectionConfigSchema).default([]),
  })
  .strict();

export const deliverySettingsValueSchema = z
  .object({
    flatFeePaise: z.number().int().min(0).default(4900),
    freeShippingThresholdPaise: z.number().int().min(0).default(49900),
    defaultEtaDays: z.number().int().min(1).default(4),
    codEnabled: z.boolean().default(true),
    codMaxOrderPaise: z.number().int().min(0).default(500000),
    returnWindowDays: z.number().int().min(0).default(7),
    allowAllPincodesInDev: z.boolean().default(true),
  })
  .strict();

export const socialSettingsValueSchema = z
  .object({
    instagram: lenientSafeHrefSchema.optional().default(""),
    facebook: lenientSafeHrefSchema.optional().default(""),
    youtube: lenientSafeHrefSchema.optional().default(""),
    whatsapp: lenientSafeHrefSchema.optional().default(""),
  })
  .strict();

export const bannerSettingsValueSchema = z
  .object({
    autoPlay: z.boolean().default(true),
    intervalSeconds: z.number().int().min(2).max(15).default(5),
    showDots: z.boolean().default(true),
    showArrows: z.boolean().default(true),
    heroEnabled: z.boolean().default(true),
    promoStripEnabled: z.boolean().default(true),
    homepageMidEnabled: z.boolean().default(true),
    categoryTopEnabled: z.boolean().default(true),
    mobileHeroAspect: z.enum(["16/9", "4/3", "2/1"]).default("16/9"),
  })
  .strict();

export type StoreSettingsValue = z.infer<typeof storeSettingsValueSchema>;
export type AnnouncementSettingsValue = z.infer<
  typeof announcementSettingsValueSchema
>;
export type HomepageSettingsValue = z.infer<typeof homepageSettingsValueSchema>;
export type DeliverySettingsValue = z.infer<typeof deliverySettingsValueSchema>;
export type SocialSettingsValue = z.infer<typeof socialSettingsValueSchema>;
export type BannerSettingsValue = z.infer<typeof bannerSettingsValueSchema>;

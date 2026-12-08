import "server-only";
import type { DbOrTx } from "@/server/db/client";
import { contentPages, storeSettings } from "@/server/db/schema/content";

export const DEFAULT_SETTINGS: Record<string, Record<string, unknown>> = {
  store: {
    name: "Tokrie Ramgarh",
    tagline: "Ramgarh ka apna local bazaar.",
    logoUrl: "/images/tokrie-logo.png",
    supportEmail: "support@example.com",
    supportPhone: "+91 00000 00000",
    address: "[[REPLACE BEFORE LAUNCH]] Market Office, Ramgarh, Jharkhand",
    gstin: "",
  },
  announcement: {
    enabled: true,
    messages: [
      {
        text: "Welcome to Tokrie Ramgarh — Ramgarh ka apna local bazaar (Demo catalog)",
        href: "/shop",
      },
      {
        text: "Local artisans & producers: submit your business to sell on Tokrie",
        href: "/sell-with-us",
      },
    ],
  },
  homepage: {
    hero: {
      eyebrow: "Ramgarh District Marketplace",
      title: "Discover the Taste and Treasures of Ramgarh.",
      subtitle:
        "Explore products made, grown, and crafted by local businesses and communities.",
      primaryCtaLabel: "Explore Products",
      primaryCtaHref: "/shop",
      secondaryCtaLabel: "Discover Local Sellers",
      secondaryCtaHref: "/sellers",
      imageUrl: "/images/products/hero-bazaar.jpg",
    },
    sections: [
      {
        key: "categories",
        enabled: true,
        title: "Shop by Category",
        subtitle: "Explore essentials, foods, crafts, and natural produce.",
      },
      {
        key: "featured",
        enabled: true,
        title: "Featured Local Products",
        subtitle: "Curated picks from across the marketplace.",
      },
      {
        key: "bestsellers",
        enabled: true,
        title: "Popular Picks",
        subtitle: "Everyday favourites and handmade staples.",
      },
      {
        key: "recent",
        enabled: true,
        title: "Recently Added",
        subtitle: "Fresh listings added to the bazaar.",
      },
      {
        key: "made_in_ramgarh",
        enabled: true,
        title: "Made in Ramgarh. Found on Tokrie.",
        subtitle: "Browse local makers and discover products by locality.",
      },
      {
        key: "sellers_spotlight",
        enabled: true,
        title: "Local Business & Artisan Spotlight",
        subtitle: "Meet the sellers shaping our marketplace.",
      },
      {
        key: "collections",
        enabled: true,
        title: "Seasonal Collections",
        subtitle: "Thoughtfully assembled hampers and seasonal picks.",
      },
      {
        key: "why_tokrie",
        enabled: true,
        title: "Why Shop With Tokrie Ramgarh",
        subtitle: "Built for trust, local discovery, and honest pricing.",
      },
      {
        key: "testimonials",
        enabled: true,
        title: "Community Notes",
        subtitle: "Customer feedback once real reviews arrive.",
      },
      {
        key: "newsletter",
        enabled: true,
        title: "Stay Updated",
        subtitle: "Get updates when new Ramgarh makers and harvests arrive.",
      },
    ],
  },
  delivery: {
    flatFeePaise: 4900,
    freeShippingThresholdPaise: 49900,
    defaultEtaDays: 4,
    codEnabled: true,
    codMaxOrderPaise: 500000,
    returnWindowDays: 7,
    allowAllPincodesInDev: true,
  },
  social: {
    instagram: "https://www.instagram.com/officialtokrie",
    facebook: "https://www.facebook.com/profile.php?id=61588277551223",
    youtube: "",
    whatsapp: "",
  },
};

const SEED_CONTENT_PAGES = [
  {
    slug: "about",
    title: "About Tokrie Ramgarh",
    body: `[[REPLACE BEFORE LAUNCH]]\n\nTokrie Ramgarh ("Ramgarh ka apna local bazaar") is a digital marketplace built to connect local businesses, artisans, farmers, and producers in Ramgarh district, Jharkhand with shoppers nearby and across India.\n\nReplace this placeholder copy with your verified brand story, founding mission, and district focus via /admin/content.`,
    seoTitle: "About Us",
    seoDescription: "Learn about Tokrie Ramgarh and our mission for local makers.",
  },
  {
    slug: "faq",
    title: "Frequently Asked Questions",
    body: `[[REPLACE BEFORE LAUNCH]]\n\n### How do I place an order?\nBrowse products, add items to your cart, check delivery availability by PIN code, and complete checkout with Cash on Delivery or online payment (when enabled).\n\n### How can local sellers join Tokrie Ramgarh?\nUse the Sell With Us form to submit your business details. Our team verifies each submission before listing products publicly.`,
    seoTitle: "FAQ",
    seoDescription: "Answers to common questions about ordering and selling on Tokrie Ramgarh.",
  },
  {
    slug: "shipping-policy",
    title: "Shipping Policy",
    body: `[[REPLACE BEFORE LAUNCH]]\n\nOrders are packed carefully and dispatched via our delivery partners. Delivery fees, free-shipping thresholds, and estimated arrival windows depend on your PIN code and active store delivery settings.`,
    seoTitle: "Shipping Policy",
    seoDescription: "Shipping charges, serviceable PIN codes, and delivery timelines.",
  },
  {
    slug: "return-policy",
    title: "Return & Refund Policy",
    body: `[[REPLACE BEFORE LAUNCH]]\n\nEligible items may be requested for return within the configured return window from delivery. Perishable food items may carry specific conditions—replace this section with your final legal policy before launch.`,
    seoTitle: "Return & Refund Policy",
    seoDescription: "Return eligibility, cancellation rules, and refund timelines.",
  },
  {
    slug: "privacy",
    title: "Privacy Policy",
    body: `[[REPLACE BEFORE LAUNCH]]\n\nWe store your account profile, saved delivery addresses, phone number, and order history solely to fulfil orders, provide customer support, and send order notifications. Replace with your reviewed legal privacy policy before launch.`,
    seoTitle: "Privacy Policy",
    seoDescription: "How Tokrie Ramgarh handles customer data and privacy.",
  },
  {
    slug: "terms",
    title: "Terms & Conditions",
    body: `[[REPLACE BEFORE LAUNCH]]\n\nBy placing an order on Tokrie Ramgarh, you agree to these marketplace terms of use, pricing accuracy rules, and dispute resolution terms. Replace with final legal text before launch.`,
    seoTitle: "Terms & Conditions",
    seoDescription: "Terms of service for Tokrie Ramgarh.",
  },
  {
    slug: "contact",
    title: "Contact Us",
    body: `[[REPLACE BEFORE LAUNCH]]\n\nHave a question about an order or want to partner with us? Use the contact form on this page or reach our support desk during working hours.`,
    seoTitle: "Contact Us",
    seoDescription: "Reach the Tokrie Ramgarh support team.",
  },
];

export async function seedSettingsAndPages(db: DbOrTx): Promise<void> {
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await db
      .insert(storeSettings)
      .values({ key, value })
      .onConflictDoNothing({ target: storeSettings.key });
  }

  for (const page of SEED_CONTENT_PAGES) {
    await db
      .insert(contentPages)
      .values({
        slug: page.slug,
        title: page.title,
        body: page.body,
        seoTitle: page.seoTitle,
        seoDescription: page.seoDescription,
      })
      .onConflictDoNothing({ target: contentPages.slug });
  }
}

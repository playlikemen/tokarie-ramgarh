import "server-only";
import type { DbOrTx } from "@/server/db/client";
import { contentPages, storeSettings } from "@/server/db/schema/content";

export const DEFAULT_SETTINGS: Record<string, Record<string, unknown>> = {
  store: {
    name: "Ramgarh की Tokrie",
    tagline: "Ramgarh ka apna local bazaar.",
    logoUrl: "/images/tokrie-logo.png",
    supportEmail: "support@tokrie.in",
    supportPhone: "+91 6553-222104",
    address: "District Facilitation Centre, Collectorate Campus, Ramgarh, Jharkhand 829122",
    gstin: "",
  },
  announcement: {
    enabled: true,
    messages: [
      {
        text: "Welcome to Ramgarh की Tokrie — Ramgarh ka apna local bazaar (Demo catalog)",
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
        title: "Why Shop With Ramgarh की Tokrie",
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
    title: "About Ramgarh की Tokrie",
    body: `Ramgarh की Tokrie (*"Ramgarh ka apna local bazaar"*) is the district marketplace initiative connecting Ramgarh's verified Self Help Groups (SHGs), Farmer Producer Organizations (FPOs), village artisans, and local micro-enterprises directly with buyers across Ramgarh and India.

## Mission & District Identity
Ramgarh's six blocks — Ramgarh, Patratu, Mandu, Gola, Chitarpur, and Dulmi — are home to authentic forest honey, bamboo and Sohrai crafts, traditional handloom, stone-ground spices, and artisanal foods. Ramgarh की Tokrie gives local makers an organized digital storefront with honest pricing and reliable fulfilment.

## Verified Seller Standards
Every seller listed on Tokrie undergoes identity, block-level location, and registration/certification verification (including Udyam, SHG, FSSAI, Craftmark, or Handloom Mark where applicable) before products go live.

## Transparent Payments & Dispatch
Shoppers can pay securely via UPI, card, or netbanking powered by Razorpay, or choose Cash on Delivery on serviceable PIN codes across Ramgarh district.`,
    seoTitle: "About Us",
    seoDescription: "Learn about Ramgarh की Tokrie and our mission for local makers across Ramgarh's six blocks.",
  },
  {
    slug: "faq",
    title: "Frequently Asked Questions",
    body: `Quick answers for shoppers, self-help groups, and local artisans across Ramgarh district.

## How do I place an order?
Browse products by category or block, check delivery availability by 6-digit PIN code, add items to your cart, and complete checkout using UPI / Card / Netbanking or Cash on Delivery (where eligible).

## Which blocks in Ramgarh are covered?
Delivery covers all six administrative blocks — **Ramgarh, Patratu, Mandu, Gola, Chitarpur, and Dulmi** — across verified district PIN codes including 829122, 829102, 829126, 829119, 825316, and more.

## How can local SHGs, FPOs, and artisans sell on Tokrie?
Submit the **Sell With Us** application with your organization type (SHG, FPO, Artisan, MSME, or Cooperative), registration or FSSAI/Craftmark credentials, and block details. Our district facilitation desk verifies each application before onboarding.

## How are returns and refunds handled?
Eligible non-perishable items can be requested for return within 7 days of delivery from your **My Orders** page. Refunds for prepaid orders return to your original UPI/card payment instrument; COD refunds are settled directly.`,
    seoTitle: "FAQ",
    seoDescription: "Answers to common questions about ordering and selling on Ramgarh की Tokrie.",
  },
  {
    slug: "shipping-policy",
    title: "Shipping Policy",
    body: `Every order on Ramgarh की Tokrie is packed carefully by the originating producer or cluster packaging hub and dispatched with transparent tracking.

## Serviceable Zones & PIN Auto-Detection
Entering your 6-digit PIN code automatically identifies your Ramgarh locality, block, shipping fee, and estimated arrival window before checkout.

## Shipping Charges & Free Delivery
Standard local shipping fees apply per active delivery settings, with complimentary delivery unlocked above the configured order threshold.

## Dispatch & Estimated Arrival
Orders within Ramgarh district typically arrive within 2–4 working days, with milestone tracking updated at every stage from packing to doorstep delivery.`,
    seoTitle: "Shipping Policy",
    seoDescription: "Shipping charges, serviceable Ramgarh PIN codes, and delivery timelines.",
  },
  {
    slug: "return-policy",
    title: "Return & Refund Policy",
    body: `Customer trust matters as much as maker livelihood. Review the return and refund guidelines before requesting an adjustment.

## Eligibility Window
Non-perishable crafts, handloom, home decor, and packaged staples may be requested for return within the active return window (7 days from delivery) if unused and in original packaging.

## Damaged or Incorrect Items
If a parcel arrives damaged in transit or differs from the listing, raise a request from your order details page with photos within 48 hours of delivery for priority replacement or refund.

## Refund Timelines
Approved refunds are initiated promptly. Razorpay UPI, card, and netbanking refunds reflect within 5–7 bank working days; Cash on Delivery orders are refunded via bank transfer/UPI after confirmation.`,
    seoTitle: "Return & Refund Policy",
    seoDescription: "Return eligibility, cancellation rules, and refund timelines for Ramgarh की Tokrie.",
  },
  {
    slug: "privacy",
    title: "Privacy Policy",
    body: `Ramgarh की Tokrie respects customer and seller privacy and collects only what is necessary to operate safe commerce.

## Information We Collect
We store your profile details, saved delivery addresses, contact phone number, and order history solely to fulfil orders, coordinate local delivery, and send transactional notifications.

## Payment Security
Online payments are processed over encrypted Razorpay checkout sessions. Ramgarh की Tokrie does not store raw card numbers, CVVs, or UPI PINs on marketplace servers.

## Data Access & Support
You may view or update saved addresses and profile preferences anytime from your account dashboard, or contact support@tokrie.in for account assistance.`,
    seoTitle: "Privacy Policy",
    seoDescription: "How Ramgarh की Tokrie handles customer data and privacy.",
  },
  {
    slug: "terms",
    title: "Terms & Conditions",
    body: `By accessing or ordering on Ramgarh की Tokrie, you agree to the marketplace usage guidelines below.

## Seller & Listing Authenticity
Sellers commit to honest pricing, accurate net weights, lawful certifications (such as FSSAI for food items), and timely order handoff.

## Orders, Cancellations & COD Verification
Orders may be cancelled prior to dispatch. For high-value Cash on Delivery orders or unserviceable PIN codes, the facilitation desk may confirm address accuracy prior to shipment.

## Jurisdiction & Grievance Redressal
Marketplace disputes and consumer support requests are addressed promptly by the Ramgarh District Facilitation Desk in Ramgarh, Jharkhand.`,
    seoTitle: "Terms & Conditions",
    seoDescription: "Terms of service for Ramgarh की Tokrie.",
  },
  {
    slug: "contact",
    title: "Contact Us",
    body: `Have a question about an order, delivery PIN code, or seller onboarding? Connect with our Ramgarh marketplace facilitation team.

## District Facilitation Desk
**Address:** District Facilitation Centre, Collectorate Campus, Ramgarh, Jharkhand 829122  
**Email:** support@tokrie.in · **Phone:** +91 6553-222104

## Support Hours
Monday to Saturday, 10:00 AM – 6:00 PM IST. Use the enquiry form below for written order or partnership follow-ups.`,
    seoTitle: "Contact Us",
    seoDescription: "Reach the Ramgarh की Tokrie support team.",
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

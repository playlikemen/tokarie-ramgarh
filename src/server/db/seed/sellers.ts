import "server-only";
import { eq } from "drizzle-orm";
import type { DbOrTx } from "@/server/db/client";
import { sellers } from "@/server/db/schema/catalog";

interface DemoSellerSeed {
  slug: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  email: string;
  description: string;
  story: string;
  localitySlug: string;
  profileImageUrl: string;
  status: "active" | "pending" | "inactive";
  verification: "verified" | "unverified";
  isFeatured: boolean;
}

const DEMO_SELLERS: DemoSellerSeed[] = [
  {
    slug: "demo-pickle-kitchen",
    businessName: "Sample Pickle Kitchen (Demo)",
    contactPerson: "Demo Contact A",
    phone: "9000000001",
    email: "seller-demo-1@example.com",
    description: "Small-batch pantry pickles, spice blends, and festive snacks.",
    story:
      "Sample seller profile for testing storefront and admin workflows. Replace with verified local business story before launch.",
    localitySlug: "demo-block-a",
    profileImageUrl: "/images/placeholders/spice-jar.svg",
    status: "active",
    verification: "verified",
    isFeatured: true,
  },
  {
    slug: "demo-harvest-collective",
    businessName: "Sample Harvest Collective (Demo)",
    contactPerson: "Demo Contact B",
    phone: "9000000002",
    email: "seller-demo-2@example.com",
    description: "Unpolished grains, millets, oilseeds, and dried kitchen roots.",
    story:
      "Sample seller profile representing agricultural listings. Replace with real producer records before launch.",
    localitySlug: "demo-block-b",
    profileImageUrl: "/images/placeholders/grain-harvest.svg",
    status: "active",
    verification: "verified",
    isFeatured: true,
  },
  {
    slug: "demo-tokri-craft-studio",
    businessName: "Sample Tokri Craft Studio (Demo)",
    contactPerson: "Demo Contact C",
    phone: "9000000003",
    email: "seller-demo-3@example.com",
    description: "Woven bamboo baskets, clay vessels, and handcrafted home decor.",
    story:
      "Sample seller profile showcasing handicraft categories. Replace with verified artisan records before launch.",
    localitySlug: "demo-town",
    profileImageUrl: "/images/placeholders/basket-weave.svg",
    status: "active",
    verification: "verified",
    isFeatured: true,
  },
  {
    slug: "demo-loom-atelier",
    businessName: "Sample Loom Atelier (Demo)",
    contactPerson: "Demo Contact D",
    phone: "9000000004",
    email: "seller-demo-4@example.com",
    description: "Everyday cotton weaves, handloom stoles, and table linens.",
    story:
      "Sample seller profile for textiles and clothing listings. Replace with real weaver records before launch.",
    localitySlug: "demo-town",
    profileImageUrl: "/images/placeholders/handloom-cloth.svg",
    status: "active",
    verification: "verified",
    isFeatured: false,
  },
  {
    slug: "demo-forest-pantry",
    businessName: "Sample Forest Pantry (Demo)",
    contactPerson: "Demo Contact E",
    phone: "9000000005",
    email: "seller-demo-5@example.com",
    description: "Raw honey, stitched leafware, beeswax, and herbal home care.",
    story:
      "Sample unverified seller profile to exercise verification states in admin.",
    localitySlug: "demo-block-a",
    profileImageUrl: "/images/placeholders/sal-leaf.svg",
    status: "active",
    verification: "unverified",
    isFeatured: false,
  },
  {
    slug: "demo-seasonal-hampers",
    businessName: "Sample Seasonal Hampers (Demo)",
    contactPerson: "Demo Contact F",
    phone: "9000000006",
    email: "seller-demo-6@example.com",
    description: "Gift boxes and festive assortments (inactive demo record).",
    story:
      "Sample inactive seller record for admin filtering and status testing.",
    localitySlug: "demo-block-b",
    profileImageUrl: "/images/placeholders/gift-hamper.svg",
    status: "inactive",
    verification: "unverified",
    isFeatured: false,
  },
];

export async function seedSellers(
  db: DbOrTx,
  localityIds: Map<string, string>,
): Promise<Map<string, string>> {
  const idBySlug = new Map<string, string>();

  for (const s of DEMO_SELLERS) {
    const [existing] = await db
      .select({ id: sellers.id })
      .from(sellers)
      .where(eq(sellers.slug, s.slug))
      .limit(1);

    if (existing) {
      idBySlug.set(s.slug, existing.id);
      continue;
    }

    const localityId = localityIds.get(s.localitySlug) ?? null;
    const [inserted] = await db
      .insert(sellers)
      .values({
        slug: s.slug,
        businessName: s.businessName,
        contactPerson: s.contactPerson,
        phone: s.phone,
        email: s.email,
        description: s.description,
        story: s.story,
        localityId,
        profileImageUrl: s.profileImageUrl,
        logoUrl: s.profileImageUrl,
        status: s.status,
        verification: s.verification,
        verifiedAt: s.verification === "verified" ? new Date() : null,
        isFeatured: s.isFeatured,
        isDemo: true,
      })
      .returning({ id: sellers.id });

    if (!inserted) throw new Error(`Failed to insert seller ${s.slug}`);
    idBySlug.set(s.slug, inserted.id);
  }

  return idBySlug;
}

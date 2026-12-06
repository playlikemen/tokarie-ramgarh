import "server-only";
import { eq } from "drizzle-orm";
import type { DbOrTx } from "@/server/db/client";
import { categories } from "@/server/db/schema/catalog";

interface CategorySeed {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  children: Array<{
    name: string;
    slug: string;
    description: string;
  }>;
}

const CATEGORY_TREE: CategorySeed[] = [
  {
    name: "Food and Groceries",
    slug: "food-and-groceries",
    description: "Everyday pantry staples, spices, pickles, and sweeteners.",
    imageUrl: "/images/placeholders/spice-jar.svg",
    sortOrder: 1,
    children: [
      {
        name: "Spices & Masalas",
        slug: "spices-and-masalas",
        description: "Whole and stone-ground everyday cooking spices.",
      },
      {
        name: "Pickles & Chutneys",
        slug: "pickles-and-chutneys",
        description: "Small-batch oil pickles and tangy condiments.",
      },
      {
        name: "Grains & Pulses",
        slug: "grains-and-pulses",
        description: "Unpolished dals, rice varieties, and flours.",
      },
      {
        name: "Honey & Sweeteners",
        slug: "honey-and-sweeteners",
        description: "Jaggery blocks, unrefined sugar, and raw honey.",
      },
    ],
  },
  {
    name: "Local Produce and Agriculture",
    slug: "local-produce-and-agriculture",
    description: "Farm-grown grains, millets, oilseeds, and seasonal produce.",
    imageUrl: "/images/placeholders/grain-harvest.svg",
    sortOrder: 2,
    children: [
      {
        name: "Millets & Coarse Grains",
        slug: "millets-and-coarse-grains",
        description: "Ragi, jowar, and traditional grain staples.",
      },
      {
        name: "Cold-Pressed Oils & Seeds",
        slug: "cold-pressed-oils-and-seeds",
        description: "Mustard, sesame, and oilseed harvests.",
      },
      {
        name: "Dry Roots & Botanicals",
        slug: "dry-roots-and-botanicals",
        description: "Sun-dried turmeric fingers, ginger, and farm herbs.",
      },
    ],
  },
  {
    name: "Traditional Foods and Snacks",
    slug: "traditional-foods-and-snacks",
    description: "Regional sweets, festive savouries, and roasted snacks.",
    imageUrl: "/images/placeholders/spice-jar.svg",
    sortOrder: 3,
    children: [
      {
        name: "Traditional Sweets",
        slug: "traditional-sweets",
        description: "Festive laddus, thekua, and dry-fruit mithai.",
      },
      {
        name: "Savoury Snacks",
        slug: "savoury-snacks",
        description: "Roasted chana, papad, and crispy namkeen.",
      },
      {
        name: "Papad & Vadi",
        slug: "papad-and-vadi",
        description: "Sun-dried lentil papads and cooking vadis.",
      },
    ],
  },
  {
    name: "Handicrafts and Handmade Products",
    slug: "handicrafts-and-handmade-products",
    description: "Bamboo baskets, pottery, metal craft, and woodware.",
    imageUrl: "/images/placeholders/basket-weave.svg",
    sortOrder: 4,
    children: [
      {
        name: "Bamboo & Cane Craft",
        slug: "bamboo-and-cane-craft",
        description: "Hand-woven baskets, trays, and utility containers.",
      },
      {
        name: "Terracotta & Pottery",
        slug: "terracotta-and-pottery",
        description: "Hand-thrown clay pots, kulhads, and lamps.",
      },
      {
        name: "Metal & Wood Craft",
        slug: "metal-and-wood-craft",
        description: "Handcrafted decorative and utility pieces.",
      },
    ],
  },
  {
    name: "Clothing and Textiles",
    slug: "clothing-and-textiles",
    description: "Handloom cottons, tussar weaves, stoles, and gamchas.",
    imageUrl: "/images/placeholders/handloom-cloth.svg",
    sortOrder: 5,
    children: [
      {
        name: "Sarees & Dupattas",
        slug: "sarees-and-dupattas",
        description: "Woven cotton and tussar-blend drapes.",
      },
      {
        name: "Stoles & Gamchas",
        slug: "stoles-and-gamchas",
        description: "Everyday breathable cotton weaves.",
      },
      {
        name: "Table & Home Linens",
        slug: "table-and-home-linens",
        description: "Handloom runners, cushion covers, and mats.",
      },
    ],
  },
  {
    name: "Home and Lifestyle",
    slug: "home-and-lifestyle",
    description: "Utilitarian craft pieces, brassware, and natural home care.",
    imageUrl: "/images/placeholders/brass-craft.svg",
    sortOrder: 6,
    children: [
      {
        name: "Kitchen & Dining",
        slug: "kitchen-and-dining",
        description: "Earthenware bowls, brass spoons, and wooden boards.",
      },
      {
        name: "Home Accents",
        slug: "home-accents",
        description: "Lanterns, woven wall hangings, and planters.",
      },
      {
        name: "Natural Home Care",
        slug: "natural-home-care",
        description: "Herbal incense, dhoop, and botanical cleansers.",
      },
    ],
  },
  {
    name: "Forest and Natural Products",
    slug: "forest-and-natural-products",
    description: "Beeswax, herbal infusions, mahua-free botanical goods, and sal-leafware.",
    imageUrl: "/images/placeholders/sal-leaf.svg",
    sortOrder: 7,
    children: [
      {
        name: "Leafware & Eco Plates",
        slug: "leafware-and-eco-plates",
        description: "Stitched natural leaf plates and bowls.",
      },
      {
        name: "Herbal & Botanical Care",
        slug: "herbal-and-botanical-care",
        description: "Neem, karanj, and beeswax-based balms and oils.",
      },
      {
        name: "Forest Honey & Wax",
        slug: "forest-honey-and-wax",
        description: "Raw honey jars and natural beeswax blocks.",
      },
    ],
  },
  {
    name: "Gifts and Special Collections",
    slug: "gifts-and-special-collections",
    description: "Curated festival hampers, corporate baskets, and gift boxes.",
    imageUrl: "/images/placeholders/gift-hamper.svg",
    sortOrder: 8,
    children: [
      {
        name: "Festive Hampers",
        slug: "festive-hampers",
        description: "Curated assortments for weddings and festivals.",
      },
      {
        name: "Artisan Gift Boxes",
        slug: "artisan-gift-boxes",
        description: "Ready-to-gift craft and pantry pairings.",
      },
    ],
  },
  {
    name: "Other Local Products",
    slug: "other-local-products",
    description: "Small-batch stationery, utility goods, and community finds.",
    imageUrl: "/images/placeholders/basket-weave.svg",
    sortOrder: 9,
    children: [
      {
        name: "Handmade Stationery",
        slug: "handmade-stationery",
        description: "Recycled paper notebooks and greeting cards.",
      },
      {
        name: "Utility & Everyday Goods",
        slug: "utility-and-everyday-goods",
        description: "Practical locally crafted household items.",
      },
    ],
  },
];

export async function seedCategories(
  db: DbOrTx,
): Promise<Map<string, string>> {
  const idBySlug = new Map<string, string>();

  for (const cat of CATEGORY_TREE) {
    const [existing] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, cat.slug))
      .limit(1);

    let parentId: string;
    if (existing) {
      parentId = existing.id;
    } else {
      const [inserted] = await db
        .insert(categories)
        .values({
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          imageUrl: cat.imageUrl,
          sortOrder: cat.sortOrder,
          isActive: true,
        })
        .returning({ id: categories.id });
      if (!inserted) throw new Error(`Failed to insert category ${cat.slug}`);
      parentId = inserted.id;
    }
    idBySlug.set(cat.slug, parentId);

    for (let idx = 0; idx < cat.children.length; idx += 1) {
      const child = cat.children[idx]!;
      const [existingChild] = await db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.slug, child.slug))
        .limit(1);

      if (existingChild) {
        idBySlug.set(child.slug, existingChild.id);
      } else {
        const [insertedChild] = await db
          .insert(categories)
          .values({
            parentId,
            name: child.name,
            slug: child.slug,
            description: child.description,
            imageUrl: cat.imageUrl,
            sortOrder: idx + 1,
            isActive: true,
          })
          .returning({ id: categories.id });
        if (!insertedChild) {
          throw new Error(`Failed to insert subcategory ${child.slug}`);
        }
        idBySlug.set(child.slug, insertedChild.id);
      }
    }
  }

  return idBySlug;
}

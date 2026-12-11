import "server-only";
import { eq } from "drizzle-orm";
import type { DbOrTx } from "@/server/db/client";
import {
  type ExternalBuyLink,
  productImages,
  productVariants,
  products,
} from "@/server/db/schema/catalog";
import { inventory, inventoryMovements } from "@/server/db/schema/inventory";

const GROCERY_CATEGORIES = new Set([
  "pickles-and-chutneys",
  "spices-and-masalas",
  "grains-and-pulses",
  "honey-and-sweeteners",
  "millets-and-coarse-grains",
  "cold-pressed-oils-and-seeds",
  "dry-roots-and-botanicals",
  "traditional-sweets",
  "savoury-snacks",
  "papad-and-vadi",
  "forest-honey-and-wax",
]);

export function buildSampleExternalLinks(
  name: string,
  categorySlug: string,
): ExternalBuyLink[] {
  const cleanName = name.replace(/\s*\(Demo\)$/i, "").trim();
  const q = encodeURIComponent(cleanName);
  const myntraSlug = encodeURIComponent(
    cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, ""),
  );

  if (GROCERY_CATEGORIES.has(categorySlug)) {
    return [
      { platform: "Amazon", url: `https://www.amazon.in/s?k=${q}` },
      { platform: "Flipkart", url: `https://www.flipkart.com/search?q=${q}` },
      { platform: "JioMart", url: `https://www.jiomart.com/search/${q}` },
      { platform: "Meesho", url: `https://www.meesho.com/search?q=${q}` },
    ];
  }

  return [
    { platform: "Amazon", url: `https://www.amazon.in/s?k=${q}` },
    { platform: "Flipkart", url: `https://www.flipkart.com/search?q=${q}` },
    { platform: "Myntra", url: `https://www.myntra.com/${myntraSlug}` },
    { platform: "Meesho", url: `https://www.meesho.com/search?q=${q}` },
  ];
}

interface DemoVariantSpec {
  sku: string;
  name: string;
  optionValues: Record<string, string>;
  mrpPaise: number;
  pricePaise: number;
  weightGrams: number;
  onHand: number;
  lowStockThreshold: number;
}

interface DemoProductSeed {
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  categorySlug: string;
  sellerSlug: string;
  imageUrl: string;
  imageAlt: string;
  isFeatured: boolean;
  isBestseller: boolean;
  tags: string[];
  specifications: Array<{ label: string; value: string }>;
  variants: DemoVariantSpec[];
}

const DEMO_PRODUCTS: DemoProductSeed[] = [
  // 1. Food and Groceries (4)
  {
    slug: "demo-mango-pickle-mustard-oil",
    name: "Traditional Mango Pickle (Demo)",
    shortDescription: "Sun-cured raw mango pieces spiced in mustard oil.",
    description:
      "Sample product listing. Prepared in small batches with whole spices and mustard oil. Packed in a food-grade jar.",
    categorySlug: "pickles-and-chutneys",
    sellerSlug: "demo-pickle-kitchen",
    imageUrl: "/images/products/mango-pickle.jpg",
    imageAlt: "Jar of spiced mango pickle in mustard oil",
    isFeatured: true,
    isBestseller: true,
    tags: ["pickle", "mango", "achaar", "pantry"],
    specifications: [
      { label: "Packaging", value: "Glass Jar" },
      { label: "Shelf Life", value: "9 months" },
    ],
    variants: [
      {
        sku: "TR-DEMO-001-250",
        name: "250 g",
        optionValues: { Weight: "250 g" },
        mrpPaise: 18000,
        pricePaise: 14900,
        weightGrams: 250,
        onHand: 24,
        lowStockThreshold: 5,
      },
      {
        sku: "TR-DEMO-001-500",
        name: "500 g",
        optionValues: { Weight: "500 g" },
        mrpPaise: 32000,
        pricePaise: 26900,
        weightGrams: 500,
        onHand: 14,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-stone-ground-haldi-powder",
    name: "Stone-Ground Haldi Powder (Demo)",
    shortDescription: "Aromatic yellow turmeric powder milled in small lots.",
    description:
      "Sample product listing. Finely ground turmeric powder suitable for everyday cooking and warm milk.",
    categorySlug: "spices-and-masalas",
    sellerSlug: "demo-pickle-kitchen",
    imageUrl: "/images/products/haldi-powder.jpg",
    imageAlt: "Stone-ground turmeric powder with whole Indian spices",
    isFeatured: false,
    isBestseller: true,
    tags: ["turmeric", "haldi", "spices", "masala"],
    specifications: [{ label: "Form", value: "Fine Powder" }],
    variants: [
      {
        sku: "TR-DEMO-002-200",
        name: "200 g",
        optionValues: { Weight: "200 g" },
        mrpPaise: 12000,
        pricePaise: 9900,
        weightGrams: 200,
        onHand: 3,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-unpolished-arhar-dal",
    name: "Unpolished Toor Arhar Dal (Demo)",
    shortDescription: "Clean, unpolished split pigeon peas for daily meals.",
    description:
      "Sample product listing. Sorted and packed without artificial polish or oil coating.",
    categorySlug: "grains-and-pulses",
    sellerSlug: "demo-harvest-collective",
    imageUrl: "/images/products/arhar-dal.jpg",
    imageAlt: "Unpolished split yellow pigeon pea toor dal",
    isFeatured: false,
    isBestseller: false,
    tags: ["dal", "pulses", "grains", "pantry"],
    specifications: [{ label: "Storage", value: "Store in a cool dry container" }],
    variants: [
      {
        sku: "TR-DEMO-003-1KG",
        name: "1 kg",
        optionValues: { Weight: "1 kg" },
        mrpPaise: 19500,
        pricePaise: 17500,
        weightGrams: 1000,
        onHand: 30,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-sugarcane-jaggery-cubes",
    name: "Desi Sugarcane Jaggery Cubes (Demo)",
    shortDescription: "Rich, caramel-toned gud cubes with no added bleachers.",
    description:
      "Sample product listing. Convenient bite-sized jaggery cubes for tea, sweets, and everyday use.",
    categorySlug: "honey-and-sweeteners",
    sellerSlug: "demo-pickle-kitchen",
    imageUrl: "/images/products/jaggery-cubes.jpg",
    imageAlt: "Artisanal sugarcane jaggery preparation in traditional pan",
    isFeatured: true,
    isBestseller: false,
    tags: ["jaggery", "gud", "sweetener"],
    specifications: [{ label: "Form", value: "Cubes" }],
    variants: [
      {
        sku: "TR-DEMO-004-500",
        name: "500 g",
        optionValues: { Weight: "500 g" },
        mrpPaise: 11000,
        pricePaise: 9500,
        weightGrams: 500,
        onHand: 0,
        lowStockThreshold: 5,
      },
    ],
  },

  // 2. Local Produce and Agriculture (4)
  {
    slug: "demo-finger-millet-ragi-flour",
    name: "Whole Ragi Finger Millet Flour (Demo)",
    shortDescription: "Freshly milled red finger millet flour rich in fibre.",
    description:
      "Sample product listing. Suitable for rotis, porridge, and wholesome baking.",
    categorySlug: "millets-and-coarse-grains",
    sellerSlug: "demo-harvest-collective",
    imageUrl: "/images/products/ragi-flour.jpg",
    imageAlt: "Whole red finger millet ragi grains",
    isFeatured: true,
    isBestseller: true,
    tags: ["ragi", "millet", "flour", "grains"],
    specifications: [{ label: "Grain", value: "Whole Finger Millet" }],
    variants: [
      {
        sku: "TR-DEMO-005-500",
        name: "500 g",
        optionValues: { Weight: "500 g" },
        mrpPaise: 9500,
        pricePaise: 8500,
        weightGrams: 500,
        onHand: 22,
        lowStockThreshold: 5,
      },
      {
        sku: "TR-DEMO-005-1KG",
        name: "1 kg",
        optionValues: { Weight: "1 kg" },
        mrpPaise: 18000,
        pricePaise: 15900,
        weightGrams: 1000,
        onHand: 18,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-kacchi-ghani-mustard-oil",
    name: "Cold-Pressed Yellow Mustard Oil (Demo)",
    shortDescription: "Pungent, cold-pressed cooking oil in a sealed bottle.",
    description:
      "Sample product listing. Expeller-pressed mustard oil suitable for pickles and everyday tadka.",
    categorySlug: "cold-pressed-oils-and-seeds",
    sellerSlug: "demo-harvest-collective",
    imageUrl: "/images/products/mustard-oil.jpg",
    imageAlt: "Cold-pressed yellow mustard oil bottle with mustard seeds",
    isFeatured: true,
    isBestseller: false,
    tags: ["mustard", "oil", "cold-pressed"],
    specifications: [{ label: "Extraction", value: "Cold-pressed" }],
    variants: [
      {
        sku: "TR-DEMO-006-1L",
        name: "1 Litre",
        optionValues: { Volume: "1 Litre" },
        mrpPaise: 32000,
        pricePaise: 28500,
        weightGrams: 950,
        onHand: 16,
        lowStockThreshold: 4,
      },
    ],
  },
  {
    slug: "demo-sun-dried-ginger-slices",
    name: "Sun-Dried Ginger Slices (Demo)",
    shortDescription: "Whole dried ginger slices for decoctions and spice blends.",
    description:
      "Sample product listing. Gently sun-dried ginger slices ready for tea and masala grinding.",
    categorySlug: "dry-roots-and-botanicals",
    sellerSlug: "demo-harvest-collective",
    imageUrl: "/images/products/dried-ginger.jpg",
    imageAlt: "Dried natural ginger roots",
    isFeatured: false,
    isBestseller: false,
    tags: ["ginger", "sonth", "botanical"],
    specifications: [{ label: "Type", value: "Whole Dried" }],
    variants: [
      {
        sku: "TR-DEMO-007-250",
        name: "250 g",
        optionValues: { Weight: "250 g" },
        mrpPaise: 16000,
        pricePaise: 14500,
        weightGrams: 250,
        onHand: 4,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-roasted-black-sesame-seeds",
    name: "Unpolished Black Sesame Seeds (Demo)",
    shortDescription: "Nutty whole til seeds cleaned for chutneys and laddus.",
    description:
      "Sample product listing. Double-cleaned black sesame seeds for winter sweets and tempering.",
    categorySlug: "cold-pressed-oils-and-seeds",
    sellerSlug: "demo-harvest-collective",
    imageUrl: "/images/products/black-sesame.jpg",
    imageAlt: "Whole black sesame seeds",
    isFeatured: false,
    isBestseller: false,
    tags: ["sesame", "til", "seeds"],
    specifications: [{ label: "Grade", value: "Cleaned Whole" }],
    variants: [
      {
        sku: "TR-DEMO-008-250",
        name: "250 g",
        optionValues: { Weight: "250 g" },
        mrpPaise: 13000,
        pricePaise: 11500,
        weightGrams: 250,
        onHand: 19,
        lowStockThreshold: 5,
      },
    ],
  },

  // 3. Traditional Foods and Snacks (4)
  {
    slug: "demo-whole-wheat-jaggery-thekua",
    name: "Whole Wheat Jaggery Thekua (Demo)",
    shortDescription: "Crisp festive biscuits made with wheat flour and gud.",
    description:
      "Sample product listing. Traditional dry snack prepared in small batches for tea-time and gifting.",
    categorySlug: "traditional-sweets",
    sellerSlug: "demo-pickle-kitchen",
    imageUrl: "/images/products/thekua.jpg",
    imageAlt: "Traditional whole wheat and jaggery thekua sweets",
    isFeatured: true,
    isBestseller: true,
    tags: ["thekua", "sweets", "jaggery", "snacks"],
    specifications: [{ label: "Sweetener", value: "Jaggery" }],
    variants: [
      {
        sku: "TR-DEMO-009-300",
        name: "300 g",
        optionValues: { Weight: "300 g" },
        mrpPaise: 19000,
        pricePaise: 16500,
        weightGrams: 300,
        onHand: 25,
        lowStockThreshold: 5,
      },
      {
        sku: "TR-DEMO-009-600",
        name: "600 g",
        optionValues: { Weight: "600 g" },
        mrpPaise: 36000,
        pricePaise: 31000,
        weightGrams: 600,
        onHand: 12,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-til-jaggery-laddu",
    name: "Sesame & Jaggery Tilkut Bites (Demo)",
    shortDescription: "Crunchy roasted sesame and jaggery bites.",
    description:
      "Sample product listing. Classic winter sweet bite packed in moisture-sealed pouches.",
    categorySlug: "traditional-sweets",
    sellerSlug: "demo-pickle-kitchen",
    imageUrl: "/images/products/tilkut-laddu.jpg",
    imageAlt: "Crisp roasted sesame and jaggery laddu",
    isFeatured: false,
    isBestseller: false,
    tags: ["tilkut", "laddu", "sesame", "sweets"],
    specifications: [{ label: "Pack", value: "Air-tight box" }],
    variants: [
      {
        sku: "TR-DEMO-010-250",
        name: "250 g",
        optionValues: { Weight: "250 g" },
        mrpPaise: 17500,
        pricePaise: 15500,
        weightGrams: 250,
        onHand: 15,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-spiced-roasted-chana",
    name: "Spiced Roasted Chana Jor (Demo)",
    shortDescription: "Crispy flattened chickpeas tossed in mild chaat spice.",
    description:
      "Sample product listing. Light evening snack with zero artificial colours.",
    categorySlug: "savoury-snacks",
    sellerSlug: "demo-pickle-kitchen",
    imageUrl: "/images/products/roasted-chana.jpg",
    imageAlt: "Spiced roasted chickpeas in steel bowl",
    isFeatured: false,
    isBestseller: true,
    tags: ["chana", "namkeen", "snacks"],
    specifications: [{ label: "Spice Level", value: "Mild" }],
    variants: [
      {
        sku: "TR-DEMO-011-200",
        name: "200 g",
        optionValues: { Weight: "200 g" },
        mrpPaise: 9000,
        pricePaise: 7900,
        weightGrams: 200,
        onHand: 32,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-hand-rolled-moong-papad",
    name: "Hand-Rolled Moong Dal Papad (Demo)",
    shortDescription: "Sun-dried black pepper moong papads ready to roast.",
    description:
      "Sample product listing. Thin, crisp lentil papads seasoned with crushed black pepper and cumin.",
    categorySlug: "papad-and-vadi",
    sellerSlug: "demo-pickle-kitchen",
    imageUrl: "/images/products/moong-papad.jpg",
    imageAlt: "Roasted crisp masala papad",
    isFeatured: false,
    isBestseller: false,
    tags: ["papad", "moong", "snack"],
    specifications: [{ label: "Cooking", value: "Roast or fry" }],
    variants: [
      {
        sku: "TR-DEMO-012-250",
        name: "250 g",
        optionValues: { Weight: "250 g" },
        mrpPaise: 13000,
        pricePaise: 11000,
        weightGrams: 250,
        onHand: 2,
        lowStockThreshold: 5,
      },
    ],
  },

  // 4. Handicrafts and Handmade Products (4)
  {
    slug: "demo-handwoven-bamboo-tokri",
    name: "Hand-Woven Bamboo Tokri Basket (Demo)",
    shortDescription: "Sturdy split-bamboo fruit and bread basket.",
    description:
      "Sample product listing. Woven from seasoned bamboo strips with a smooth rim finish for table or pantry storage.",
    categorySlug: "bamboo-and-cane-craft",
    sellerSlug: "demo-tokri-craft-studio",
    imageUrl: "/images/products/bamboo-tokri.jpg",
    imageAlt: "Handwoven natural bamboo baskets",
    isFeatured: true,
    isBestseller: true,
    tags: ["bamboo", "tokri", "basket", "handmade"],
    specifications: [
      { label: "Material", value: "Split Bamboo" },
      { label: "Care", value: "Wipe with dry cloth" },
    ],
    variants: [
      {
        sku: "TR-DEMO-013-MED",
        name: "Medium (10 inch)",
        optionValues: { Size: "Medium" },
        mrpPaise: 45000,
        pricePaise: 34900,
        weightGrams: 350,
        onHand: 18,
        lowStockThreshold: 4,
      },
      {
        sku: "TR-DEMO-013-LRG",
        name: "Large (13 inch)",
        optionValues: { Size: "Large" },
        mrpPaise: 59000,
        pricePaise: 47900,
        weightGrams: 520,
        onHand: 9,
        lowStockThreshold: 4,
      },
    ],
  },
  {
    slug: "demo-terracotta-water-matka",
    name: "Hand-Thrown Clay Cooling Matka (Demo)",
    shortDescription: "Unpainted terracotta pot with lid for natural water cooling.",
    description:
      "Sample product listing. Breathable clay pot crafted for naturally cool drinking water.",
    categorySlug: "terracotta-and-pottery",
    sellerSlug: "demo-tokri-craft-studio",
    imageUrl: "/images/products/terracotta-matka.jpg",
    imageAlt: "Hand-thrown earthenware clay cooling water matka",
    isFeatured: true,
    isBestseller: false,
    tags: ["terracotta", "clay", "pottery", "matka"],
    specifications: [{ label: "Capacity", value: "5 Litres" }],
    variants: [
      {
        sku: "TR-DEMO-014-5L",
        name: "5 Litre",
        optionValues: { Capacity: "5 Litre" },
        mrpPaise: 55000,
        pricePaise: 44900,
        weightGrams: 2200,
        onHand: 10,
        lowStockThreshold: 3,
      },
    ],
  },
  {
    slug: "demo-bamboo-serving-tray-set",
    name: "Woven Bamboo Serving Tray Pair (Demo)",
    shortDescription: "Set of two lightweight woven bamboo trays with handles.",
    description:
      "Sample product listing. Ideal for serving tea or organizing dry countertop jars.",
    categorySlug: "bamboo-and-cane-craft",
    sellerSlug: "demo-tokri-craft-studio",
    imageUrl: "/images/products/bamboo-tray.jpg",
    imageAlt: "Handcrafted woven bamboo basketry trays",
    isFeatured: false,
    isBestseller: false,
    tags: ["bamboo", "tray", "serving", "handicraft"],
    specifications: [{ label: "Set Size", value: "2 Trays" }],
    variants: [
      {
        sku: "TR-DEMO-015-SET",
        name: "Set of 2",
        optionValues: { Pack: "Set of 2" },
        mrpPaise: 62000,
        pricePaise: 52900,
        weightGrams: 600,
        onHand: 0,
        lowStockThreshold: 3,
      },
    ],
  },
  {
    slug: "demo-carved-neem-wood-spoons",
    name: "Carved Neem Wood Cooking Spoons (Demo)",
    shortDescription: "Set of 3 smooth non-scratch neem wood spatulas.",
    description:
      "Sample product listing. Hand-sanded neem wood cooking tools finished with food-safe oil.",
    categorySlug: "metal-and-wood-craft",
    sellerSlug: "demo-tokri-craft-studio",
    imageUrl: "/images/products/neem-wood-spoons.jpg",
    imageAlt: "Hand-carved wooden cooking spoons and spatulas",
    isFeatured: false,
    isBestseller: true,
    tags: ["wood", "neem", "kitchen", "craft"],
    specifications: [{ label: "Material", value: "Seasoned Neem Wood" }],
    variants: [
      {
        sku: "TR-DEMO-016-3PC",
        name: "Set of 3",
        optionValues: { Pack: "Set of 3" },
        mrpPaise: 35000,
        pricePaise: 27900,
        weightGrams: 280,
        onHand: 21,
        lowStockThreshold: 5,
      },
    ],
  },

  // 5. Clothing and Textiles (4)
  {
    slug: "demo-handloom-cotton-stole",
    name: "Handloom Border Cotton Stole (Demo)",
    shortDescription: "Lightweight breathable cotton stole with woven border.",
    description:
      "Sample product listing. Soft everyday wrap woven on traditional handlooms.",
    categorySlug: "stoles-and-gamchas",
    sellerSlug: "demo-loom-atelier",
    imageUrl: "/images/products/cotton-stole.jpg",
    imageAlt: "Handloom woven cotton stole with traditional border",
    isFeatured: true,
    isBestseller: true,
    tags: ["handloom", "cotton", "stole", "textile"],
    specifications: [
      { label: "Fabric", value: "100% Cotton" },
      { label: "Length", value: "2.1 m" },
    ],
    variants: [
      {
        sku: "TR-DEMO-017-CREAM",
        name: "Cream & Forest",
        optionValues: { Colour: "Cream & Forest" },
        mrpPaise: 75000,
        pricePaise: 59900,
        weightGrams: 210,
        onHand: 14,
        lowStockThreshold: 4,
      },
      {
        sku: "TR-DEMO-017-TERRA",
        name: "Cream & Terracotta",
        optionValues: { Colour: "Cream & Terracotta" },
        mrpPaise: 75000,
        pricePaise: 59900,
        weightGrams: 210,
        onHand: 4,
        lowStockThreshold: 4,
      },
    ],
  },
  {
    slug: "demo-woven-cotton-gamcha-pair",
    name: "Soft Woven Cotton Gamcha Pair (Demo)",
    shortDescription: "Quick-drying absorbent checked cotton gamchas.",
    description:
      "Sample product listing. Generously sized woven cotton towels suitable for humid weather.",
    categorySlug: "stoles-and-gamchas",
    sellerSlug: "demo-loom-atelier",
    imageUrl: "/images/products/cotton-gamcha.jpg",
    imageAlt: "Traditional woven cotton gamcha textile",
    isFeatured: false,
    isBestseller: false,
    tags: ["gamcha", "cotton", "towel"],
    specifications: [{ label: "Pack", value: "2 Pieces" }],
    variants: [
      {
        sku: "TR-DEMO-018-2PC",
        name: "Pack of 2",
        optionValues: { Pack: "Pack of 2" },
        mrpPaise: 39000,
        pricePaise: 32900,
        weightGrams: 300,
        onHand: 28,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-cotton-tussar-blend-dupatta",
    name: "Textured Cotton-Blend Dupatta (Demo)",
    shortDescription: "2.4 m drape with subtle terracotta temple border.",
    description:
      "Sample product listing. Versatile woven dupatta pairing smoothly with solid kurtas.",
    categorySlug: "sarees-and-dupattas",
    sellerSlug: "demo-loom-atelier",
    imageUrl: "/images/products/tussar-dupatta.jpg",
    imageAlt: "Traditional handloom silk-cotton weave on loom",
    isFeatured: false,
    isBestseller: false,
    tags: ["dupatta", "handloom", "drape"],
    specifications: [{ label: "Length", value: "2.4 m" }],
    variants: [
      {
        sku: "TR-DEMO-019-STD",
        name: "Standard (2.4 m)",
        optionValues: { Size: "2.4 m" },
        mrpPaise: 125000,
        pricePaise: 99900,
        weightGrams: 260,
        onHand: 11,
        lowStockThreshold: 3,
      },
    ],
  },
  {
    slug: "demo-handloom-table-runner",
    name: "Handloom Cotton Table Runner (Demo)",
    shortDescription: "Textured oatmeal weave dining runner with tasselled ends.",
    description:
      "Sample product listing. Machine-washable thick cotton runner for 4 to 6 seater tables.",
    categorySlug: "table-and-home-linens",
    sellerSlug: "demo-loom-atelier",
    imageUrl: "/images/products/table-runner.jpg",
    imageAlt: "Handloom woven cotton fabric on wooden loom",
    isFeatured: false,
    isBestseller: false,
    tags: ["table", "runner", "linen", "handloom"],
    specifications: [{ label: "Dimensions", value: "14 x 72 inches" }],
    variants: [
      {
        sku: "TR-DEMO-020-72",
        name: "72 inch",
        optionValues: { Length: "72 inch" },
        mrpPaise: 65000,
        pricePaise: 54900,
        weightGrams: 340,
        onHand: 15,
        lowStockThreshold: 4,
      },
    ],
  },

  // 6. Home and Lifestyle (4)
  {
    slug: "demo-terracotta-chai-kulhad-set",
    name: "Baked Terracotta Chai Kulhads (Demo)",
    shortDescription: "Reusable glazed-rim clay chai cups, set of 6.",
    description:
      "Sample product listing. Earthy clay kulhads fired cleanly for serving tea and lassi.",
    categorySlug: "kitchen-and-dining",
    sellerSlug: "demo-tokri-craft-studio",
    imageUrl: "/images/products/chai-kulhad.jpg",
    imageAlt: "Steaming chai served in baked terracotta kulhad cups",
    isFeatured: true,
    isBestseller: true,
    tags: ["kulhad", "chai", "terracotta", "dining"],
    specifications: [{ label: "Capacity", value: "150 ml each" }],
    variants: [
      {
        sku: "TR-DEMO-021-6PC",
        name: "Set of 6",
        optionValues: { Pack: "Set of 6" },
        mrpPaise: 32000,
        pricePaise: 24900,
        weightGrams: 750,
        onHand: 27,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-brass-oil-diya-pair",
    name: "Cast Brass Table Diya Pair (Demo)",
    shortDescription: "Heavy-base brass oil lamps for festive lighting.",
    description:
      "Sample product listing. Solid cast brass diyas with stable flat bottoms.",
    categorySlug: "home-accents",
    sellerSlug: "demo-tokri-craft-studio",
    imageUrl: "/images/products/brass-diya.jpg",
    imageAlt: "Traditional handcrafted brass oil lamp diya",
    isFeatured: false,
    isBestseller: false,
    tags: ["brass", "diya", "decor", "festive"],
    specifications: [{ label: "Material", value: "Solid Brass" }],
    variants: [
      {
        sku: "TR-DEMO-022-PAIR",
        name: "Pair (2 pcs)",
        optionValues: { Pack: "Pair" },
        mrpPaise: 58000,
        pricePaise: 49900,
        weightGrams: 420,
        onHand: 13,
        lowStockThreshold: 4,
      },
    ],
  },
  {
    slug: "demo-herbal-lemongrass-dhoop-cones",
    name: "Botanical Lemongrass Dhoop Cones (Demo)",
    shortDescription: "Charcoal-free herbal dhoop cones with brass holder.",
    description:
      "Sample product listing. Mild botanical aroma blended without synthetic fixatives.",
    categorySlug: "natural-home-care",
    sellerSlug: "demo-forest-pantry",
    imageUrl: "/images/products/dhoop-cones.jpg",
    imageAlt: "Botanical dried incense bundles",
    isFeatured: false,
    isBestseller: false,
    tags: ["dhoop", "incense", "herbal", "home"],
    specifications: [{ label: "Count", value: "40 cones" }],
    variants: [
      {
        sku: "TR-DEMO-023-40",
        name: "40 Cones",
        optionValues: { Count: "40 Cones" },
        mrpPaise: 18000,
        pricePaise: 14900,
        weightGrams: 180,
        onHand: 20,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-woven-planter-basket",
    name: "Braided Grass Indoor Planter Cover (Demo)",
    shortDescription: "Natural woven cover for 6-inch indoor plant pots.",
    description:
      "Sample product listing. Flexible woven planter cover adding warmth to living corners.",
    categorySlug: "home-accents",
    sellerSlug: "demo-tokri-craft-studio",
    imageUrl: "/images/products/planter-basket.jpg",
    imageAlt: "Woven natural fiber indoor planter basket",
    isFeatured: false,
    isBestseller: false,
    tags: ["planter", "basket", "home", "decor"],
    specifications: [{ label: "Fits Pot", value: "Up to 6 inches" }],
    variants: [
      {
        sku: "TR-DEMO-024-6IN",
        name: "6 inch",
        optionValues: { Size: "6 inch" },
        mrpPaise: 42000,
        pricePaise: 37900,
        weightGrams: 290,
        onHand: 3,
        lowStockThreshold: 5,
      },
    ],
  },

  // 7. Forest and Natural Products (4)
  {
    slug: "demo-raw-multiflora-forest-honey",
    name: "Raw Multiflora Honey (Demo)",
    shortDescription: "Unheated, unfiltered raw honey packed in glass.",
    description:
      "Sample product listing. Naturally thick raw honey; gentle crystallization over time is normal.",
    categorySlug: "forest-honey-and-wax",
    sellerSlug: "demo-forest-pantry",
    imageUrl: "/images/products/forest-honey.jpg",
    imageAlt: "Raw honey in glass jar",
    isFeatured: true,
    isBestseller: true,
    tags: ["honey", "raw", "natural"],
    specifications: [{ label: "Processing", value: "Unheated & Raw" }],
    variants: [
      {
        sku: "TR-DEMO-025-250",
        name: "250 g",
        optionValues: { Weight: "250 g" },
        mrpPaise: 26000,
        pricePaise: 22900,
        weightGrams: 250,
        onHand: 18,
        lowStockThreshold: 5,
      },
      {
        sku: "TR-DEMO-025-500",
        name: "500 g",
        optionValues: { Weight: "500 g" },
        mrpPaise: 49000,
        pricePaise: 42900,
        weightGrams: 500,
        onHand: 11,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-stitched-sal-leaf-plates",
    name: "Stitched Natural Leaf Plates (Demo)",
    shortDescription: "Biodegradable double-pressed leaf plates, pack of 25.",
    description:
      "Sample product listing. Sturdy stitched leaf plates ideal for gatherings and community meals.",
    categorySlug: "leafware-and-eco-plates",
    sellerSlug: "demo-forest-pantry",
    imageUrl: "/images/products/sal-leaf-plates.jpg",
    imageAlt: "Hand-stitched natural green leaf plates",
    isFeatured: false,
    isBestseller: false,
    tags: ["leafware", "plates", "eco", "pattal"],
    specifications: [{ label: "Diameter", value: "10 inches" }],
    variants: [
      {
        sku: "TR-DEMO-026-25",
        name: "Pack of 25",
        optionValues: { Pack: "25 Plates" },
        mrpPaise: 15000,
        pricePaise: 12900,
        weightGrams: 400,
        onHand: 40,
        lowStockThreshold: 8,
      },
    ],
  },
  {
    slug: "demo-beeswax-lip-skin-balm",
    name: "Beeswax & Kokum Skin Balm (Demo)",
    shortDescription: "Soothing dry-skin salve in a reusable tin.",
    description:
      "Sample product listing. Blended with unrefined beeswax and plant oils for dry hands and heels.",
    categorySlug: "herbal-and-botanical-care",
    sellerSlug: "demo-forest-pantry",
    imageUrl: "/images/products/beeswax-balm.jpg",
    imageAlt: "Pure golden natural beeswax pastilles",
    isFeatured: false,
    isBestseller: false,
    tags: ["beeswax", "balm", "herbal", "skincare"],
    specifications: [{ label: "Net Weight", value: "50 g" }],
    variants: [
      {
        sku: "TR-DEMO-027-50G",
        name: "50 g Tin",
        optionValues: { Size: "50 g" },
        mrpPaise: 22000,
        pricePaise: 19500,
        weightGrams: 80,
        onHand: 16,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-cold-pressed-neem-oil",
    name: "Pure Neem Seed Oil for Garden Care (Demo)",
    shortDescription: "Botanical cold-pressed neem oil for home plants.",
    description:
      "Sample product listing. Dilute with water for routine organic kitchen-garden leaf care.",
    categorySlug: "herbal-and-botanical-care",
    sellerSlug: "demo-forest-pantry",
    imageUrl: "/images/products/neem-oil.jpg",
    imageAlt: "Fresh green neem leaves and botanicals",
    isFeatured: false,
    isBestseller: false,
    tags: ["neem", "garden", "botanical"],
    specifications: [{ label: "Use", value: "Garden & external care" }],
    variants: [
      {
        sku: "TR-DEMO-028-200",
        name: "200 ml",
        optionValues: { Volume: "200 ml" },
        mrpPaise: 18000,
        pricePaise: 15900,
        weightGrams: 220,
        onHand: 0,
        lowStockThreshold: 5,
      },
    ],
  },

  // 8. Gifts and Special Collections (4)
  {
    slug: "demo-ramgarh-pantry-gift-tokri",
    name: "Pantry Staples Gift Tokri (Demo)",
    shortDescription: "Woven bamboo basket packed with honey, pickle, and thekua.",
    description:
      "Sample product listing. Reusable woven basket filled with pantry favourites for festive gifting.",
    categorySlug: "festive-hampers",
    sellerSlug: "demo-tokri-craft-studio",
    imageUrl: "/images/products/pantry-gift-tokri.jpg",
    imageAlt: "Assorted Indian pantry spices and dals",
    isFeatured: true,
    isBestseller: true,
    tags: ["gift", "hamper", "tokri", "festive"],
    specifications: [{ label: "Includes", value: "3 Pantry Items + Basket" }],
    variants: [
      {
        sku: "TR-DEMO-029-STD",
        name: "Standard Hamper",
        optionValues: { Edition: "Standard" },
        mrpPaise: 99900,
        pricePaise: 84900,
        weightGrams: 1400,
        onHand: 12,
        lowStockThreshold: 3,
      },
    ],
  },
  {
    slug: "demo-chai-time-artisan-box",
    name: "Chai-Time Clay & Snack Gift Box (Demo)",
    shortDescription: "Four terracotta kulhads paired with jaggery thekua.",
    description:
      "Sample product listing. Thoughtful housewarming box combining pottery and traditional snacks.",
    categorySlug: "artisan-gift-boxes",
    sellerSlug: "demo-tokri-craft-studio",
    imageUrl: "/images/products/chai-gift-box.jpg",
    imageAlt: "Warm spiced Indian masala chai cup",
    isFeatured: false,
    isBestseller: false,
    tags: ["gift", "chai", "kulhad", "thekua"],
    specifications: [{ label: "Box", value: "Kraft Gift Box" }],
    variants: [
      {
        sku: "TR-DEMO-030-BOX",
        name: "Gift Box",
        optionValues: { Edition: "Gift Box" },
        mrpPaise: 65000,
        pricePaise: 54900,
        weightGrams: 950,
        onHand: 10,
        lowStockThreshold: 3,
      },
    ],
  },
  {
    slug: "demo-loom-and-brass-welcome-box",
    name: "Handloom Stole & Brass Diya Set (Demo)",
    shortDescription: "Cotton stole paired with a cast brass diya pair.",
    description:
      "Sample product listing. Festive pairing wrapped in breathable cotton cloth.",
    categorySlug: "festive-hampers",
    sellerSlug: "demo-loom-atelier",
    imageUrl: "/images/products/loom-brass-box.jpg",
    imageAlt: "Traditional artisan brass lamps and craftwork",
    isFeatured: false,
    isBestseller: false,
    tags: ["gift", "handloom", "brass", "festive"],
    specifications: [{ label: "Contents", value: "1 Stole + 2 Brass Diyas" }],
    variants: [
      {
        sku: "TR-DEMO-031-BOX",
        name: "Festive Set",
        optionValues: { Edition: "Festive Set" },
        mrpPaise: 129900,
        pricePaise: 104900,
        weightGrams: 680,
        onHand: 8,
        lowStockThreshold: 3,
      },
    ],
  },
  {
    slug: "demo-harvest-grain-taster-pack",
    name: "Whole Grain & Millet Taster Pack (Demo)",
    shortDescription: "Three 500 g packs of ragi, unpolished dal, and sesame.",
    description:
      "Sample product listing. Ideal starter pack to try everyday local grains and pulses.",
    categorySlug: "artisan-gift-boxes",
    sellerSlug: "demo-harvest-collective",
    imageUrl: "/images/products/grain-taster-pack.jpg",
    imageAlt: "Assorted lentils and heirloom rice grains",
    isFeatured: false,
    isBestseller: false,
    tags: ["grains", "millet", "taster", "gift"],
    specifications: [{ label: "Total Weight", value: "1.5 kg" }],
    variants: [
      {
        sku: "TR-DEMO-032-1500",
        name: "1.5 kg Pack",
        optionValues: { Weight: "1.5 kg" },
        mrpPaise: 48000,
        pricePaise: 41900,
        weightGrams: 1500,
        onHand: 15,
        lowStockThreshold: 4,
      },
    ],
  },

  // 9. Other Local Products (4)
  {
    slug: "demo-cotton-rag-handmade-journal",
    name: "Cotton-Rag Handmade Paper Journal (Demo)",
    shortDescription: "Deckle-edge unruled notebook bound in handloom fabric.",
    description:
      "Sample product listing. Thick acid-free cotton paper suitable for sketching and notes.",
    categorySlug: "handmade-stationery",
    sellerSlug: "demo-loom-atelier",
    imageUrl: "/images/products/cotton-journal.jpg",
    imageAlt: "Hand-bound artisanal leather notebook journal",
    isFeatured: false,
    isBestseller: false,
    tags: ["journal", "notebook", "paper", "stationery"],
    specifications: [{ label: "Pages", value: "120 unruled pages" }],
    variants: [
      {
        sku: "TR-DEMO-033-A5",
        name: "A5 Hardcover",
        optionValues: { Size: "A5" },
        mrpPaise: 32000,
        pricePaise: 26900,
        weightGrams: 280,
        onHand: 22,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-canvas-market-tote-bag",
    name: "Heavyweight Cotton Bazaar Tote (Demo)",
    shortDescription: "Gusseted reusable shopping bag with wide shoulder straps.",
    description:
      "Sample product listing. Durable stitched canvas tote built for daily grocery runs.",
    categorySlug: "utility-and-everyday-goods",
    sellerSlug: "demo-loom-atelier",
    imageUrl: "/images/products/cotton-tote.jpg",
    imageAlt: "Reusable stitched cotton bazaar tote bag",
    isFeatured: true,
    isBestseller: false,
    tags: ["tote", "bag", "cotton", "reusable"],
    specifications: [{ label: "Capacity", value: "10 kg load tested" }],
    variants: [
      {
        sku: "TR-DEMO-034-STD",
        name: "Standard Tote",
        optionValues: { Size: "Standard" },
        mrpPaise: 28000,
        pricePaise: 22900,
        weightGrams: 190,
        onHand: 35,
        lowStockThreshold: 6,
      },
    ],
  },
  {
    slug: "demo-botanical-greeting-cards-set",
    name: "Pressed-Paper Greeting Cards Set (Demo)",
    shortDescription: "Set of 6 textured cards with kraft envelopes.",
    description:
      "Sample product listing. Blank inside for personal notes and festival greetings.",
    categorySlug: "handmade-stationery",
    sellerSlug: "demo-tokri-craft-studio",
    imageUrl: "/images/products/pressed-cards.jpg",
    imageAlt: "Handcrafted quilled floral paper greeting card",
    isFeatured: false,
    isBestseller: false,
    tags: ["cards", "stationery", "paper"],
    specifications: [{ label: "Pack", value: "6 Cards + Envelopes" }],
    variants: [
      {
        sku: "TR-DEMO-035-6PC",
        name: "Set of 6",
        optionValues: { Pack: "Set of 6" },
        mrpPaise: 20000,
        pricePaise: 16900,
        weightGrams: 120,
        onHand: 18,
        lowStockThreshold: 5,
      },
    ],
  },
  {
    slug: "demo-woven-coir-scrub-pads",
    name: "Natural Coconut Coir Dish Scrubbers (Demo)",
    shortDescription: "Plastic-free stitched coir kitchen scrub pads, pack of 4.",
    description:
      "Sample product listing. Biodegradable everyday dish scrubbers gentle on seasoned cookware.",
    categorySlug: "utility-and-everyday-goods",
    sellerSlug: "demo-forest-pantry",
    imageUrl: "/images/products/coir-scrubbers.jpg",
    imageAlt: "Natural dried coconut husk coir fibers",
    isFeatured: false,
    isBestseller: false,
    tags: ["coir", "kitchen", "utility", "eco"],
    specifications: [{ label: "Pack", value: "4 Scrubbers" }],
    variants: [
      {
        sku: "TR-DEMO-036-4PC",
        name: "Pack of 4",
        optionValues: { Pack: "Pack of 4" },
        mrpPaise: 12000,
        pricePaise: 9900,
        weightGrams: 140,
        onHand: 4,
        lowStockThreshold: 5,
      },
    ],
  },
];

export async function seedProducts(
  db: DbOrTx,
  categoryIds: Map<string, string>,
  sellerIds: Map<string, string>,
): Promise<Map<string, string>> {
  const productIdBySlug = new Map<string, string>();

  for (const p of DEMO_PRODUCTS) {
    const sampleLinks = buildSampleExternalLinks(p.name, p.categorySlug);
    const [existing] = await db
      .select({ id: products.id, externalLinks: products.externalLinks })
      .from(products)
      .where(eq(products.slug, p.slug))
      .limit(1);

    if (existing) {
      if (!existing.externalLinks || existing.externalLinks.length === 0) {
        await db
          .update(products)
          .set({ externalLinks: sampleLinks })
          .where(eq(products.id, existing.id));
      }
      productIdBySlug.set(p.slug, existing.id);
      continue;
    }

    const categoryId = categoryIds.get(p.categorySlug);
    const sellerId = sellerIds.get(p.sellerSlug);
    if (!categoryId || !sellerId) {
      throw new Error(
        `Missing category (${p.categorySlug}) or seller (${p.sellerSlug}) for product ${p.slug}`,
      );
    }

    const minPricePaise = Math.min(...p.variants.map((v) => v.pricePaise));
    const maxMrpPaise = Math.max(...p.variants.map((v) => v.mrpPaise));

    const [insertedProduct] = await db
      .insert(products)
      .values({
        slug: p.slug,
        name: p.name,
        shortDescription: p.shortDescription,
        description: p.description,
        categoryId,
        sellerId,
        status: "active",
        isFeatured: p.isFeatured,
        isBestseller: p.isBestseller,
        tags: p.tags,
        originLocalityId: null, // Never set origin on demo products per seed policy
        originNote: null,
        specifications: p.specifications,
        externalLinks: sampleLinks,
        minPricePaise,
        maxMrpPaise,
        seoTitle: p.name,
        seoDescription: p.shortDescription,
        publishedAt: new Date(),
        isDemo: true,
      })
      .returning({ id: products.id });

    if (!insertedProduct) throw new Error(`Failed to insert product ${p.slug}`);
    productIdBySlug.set(p.slug, insertedProduct.id);

    await db.insert(productImages).values({
      productId: insertedProduct.id,
      url: p.imageUrl,
      alt: p.imageAlt,
      width: 800,
      height: 800,
      sortOrder: 0,
      isPlaceholder: false,
    });

    for (let vIdx = 0; vIdx < p.variants.length; vIdx += 1) {
      const v = p.variants[vIdx]!;
      const [insertedVariant] = await db
        .insert(productVariants)
        .values({
          productId: insertedProduct.id,
          sku: v.sku,
          name: v.name,
          optionValues: v.optionValues,
          mrpPaise: v.mrpPaise,
          pricePaise: v.pricePaise,
          weightGrams: v.weightGrams,
          isDefault: vIdx === 0,
          isActive: true,
          sortOrder: vIdx,
        })
        .returning({ id: productVariants.id });

      if (!insertedVariant) {
        throw new Error(`Failed to insert variant ${v.sku}`);
      }

      await db.insert(inventory).values({
        variantId: insertedVariant.id,
        onHand: v.onHand,
        reserved: 0,
        lowStockThreshold: v.lowStockThreshold,
      });

      if (v.onHand > 0) {
        await db.insert(inventoryMovements).values({
          variantId: insertedVariant.id,
          deltaOnHand: v.onHand,
          deltaReserved: 0,
          reason: "initial",
          note: "Initial demo seed stock",
        });
      }
    }
  }

  return productIdBySlug;
}

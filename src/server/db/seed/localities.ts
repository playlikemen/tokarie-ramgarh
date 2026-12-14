import "server-only";
import { eq, inArray } from "drizzle-orm";
import type { DbOrTx } from "@/server/db/client";
import { deliveryZones, localities } from "@/server/db/schema/geo";

const VERIFIED_BLOCKS = [
  {
    name: "Ramgarh",
    slug: "ramgarh-block",
    pincodes: ["829122", "829102", "829126"],
    description: "Ramgarh administrative block covering Ramgarh Cantonment, Barkakana, and Saunda.",
    sortOrder: 1,
  },
  {
    name: "Patratu",
    slug: "patratu",
    pincodes: ["829119", "829118", "829117"],
    description: "Patratu administrative block covering Patratu Valley, PTPS, and Bhurkunda.",
    sortOrder: 2,
  },
  {
    name: "Mandu",
    slug: "mandu",
    pincodes: ["825316", "825313"],
    description: "Mandu administrative block covering Mandu, Ghato Tand, and Kuju.",
    sortOrder: 3,
  },
  {
    name: "Gola",
    slug: "gola",
    pincodes: ["829110"],
    description: "Gola administrative block serving agricultural and SHG producers across Gola.",
    sortOrder: 4,
  },
  {
    name: "Chitarpur",
    slug: "chitarpur",
    pincodes: ["825101", "829149"],
    description: "Chitarpur administrative block covering Chitarpur and Rajrappa.",
    sortOrder: 5,
  },
  {
    name: "Dulmi",
    slug: "dulmi",
    pincodes: ["829150"],
    description: "Dulmi administrative block serving rural artisans and forest-produce cooperatives.",
    sortOrder: 6,
  },
] as const;

const RAMGARH_PIN_ZONES: Array<{
  pincode: string;
  blockSlug: string;
  areaName: string;
  etaMinDays: number;
  etaMaxDays: number;
}> = [
  { pincode: "829122", blockSlug: "ramgarh-block", areaName: "Ramgarh Cantonment", etaMinDays: 1, etaMaxDays: 2 },
  { pincode: "829102", blockSlug: "ramgarh-block", areaName: "Barkakana", etaMinDays: 1, etaMaxDays: 3 },
  { pincode: "829126", blockSlug: "ramgarh-block", areaName: "Saunda", etaMinDays: 2, etaMaxDays: 3 },
  { pincode: "829119", blockSlug: "patratu", areaName: "Patratu", etaMinDays: 2, etaMaxDays: 3 },
  { pincode: "829118", blockSlug: "patratu", areaName: "Bhurkunda", etaMinDays: 2, etaMaxDays: 3 },
  { pincode: "829117", blockSlug: "patratu", areaName: "Patratu Thermal (PTPS)", etaMinDays: 2, etaMaxDays: 4 },
  { pincode: "825316", blockSlug: "mandu", areaName: "Mandu / Ghato Tand", etaMinDays: 2, etaMaxDays: 4 },
  { pincode: "825313", blockSlug: "mandu", areaName: "Kuju", etaMinDays: 2, etaMaxDays: 4 },
  { pincode: "829110", blockSlug: "gola", areaName: "Gola", etaMinDays: 2, etaMaxDays: 4 },
  { pincode: "825101", blockSlug: "chitarpur", areaName: "Chitarpur / Rajrappa", etaMinDays: 2, etaMaxDays: 4 },
  { pincode: "829149", blockSlug: "chitarpur", areaName: "Chitarpur Bazaar", etaMinDays: 2, etaMaxDays: 4 },
  { pincode: "829150", blockSlug: "dulmi", areaName: "Dulmi", etaMinDays: 2, etaMaxDays: 5 },
  { pincode: "822012", blockSlug: "ramgarh-block", areaName: "Mesra / Ramgarh Corridor", etaMinDays: 2, etaMaxDays: 4 },
  { pincode: "825330", blockSlug: "mandu", areaName: "Ramgarh / Kuju Corridor", etaMinDays: 2, etaMaxDays: 4 },
];

/**
 * Seeds the root Ramgarh district plus the 6 verified administrative blocks
 * (Ramgarh, Patratu, Mandu, Gola, Chitarpur, Dulmi) and eligible delivery PIN codes.
 */
export async function seedLocalities(
  db: DbOrTx,
): Promise<Map<string, string>> {
  const idBySlug = new Map<string, string>();

  const [existingRoot] = await db
    .select({ id: localities.id })
    .from(localities)
    .where(eq(localities.slug, "ramgarh"))
    .limit(1);

  let rootId: string;
  if (existingRoot) {
    rootId = existingRoot.id;
  } else {
    const [inserted] = await db
      .insert(localities)
      .values({
        name: "Ramgarh District",
        slug: "ramgarh",
        type: "block",
        district: "Ramgarh",
        pincodes: ["829122"],
        description:
          "Ramgarh district hub covering all six verified blocks across Jharkhand.",
        isActive: true,
        sortOrder: 0,
        isDemo: false,
      })
      .returning({ id: localities.id });
    if (!inserted) throw new Error("Failed to insert root locality");
    rootId = inserted.id;
  }
  idBySlug.set("ramgarh", rootId);

  // Deactivate legacy demo locality names if present in old DBs
  await db
    .update(localities)
    .set({ isActive: false })
    .where(inArray(localities.slug, ["demo-block-a", "demo-block-b", "demo-town"]));

  for (const block of VERIFIED_BLOCKS) {
    const [existing] = await db
      .select({ id: localities.id })
      .from(localities)
      .where(eq(localities.slug, block.slug))
      .limit(1);

    let blockId: string;
    if (existing) {
      blockId = existing.id;
      await db
        .update(localities)
        .set({
          name: block.name,
          parentId: rootId,
          pincodes: [...block.pincodes],
          description: block.description,
          isActive: true,
          isDemo: false,
          sortOrder: block.sortOrder,
        })
        .where(eq(localities.id, existing.id));
    } else {
      const [inserted] = await db
        .insert(localities)
        .values({
          name: block.name,
          slug: block.slug,
          type: "block",
          parentId: rootId,
          district: "Ramgarh",
          pincodes: [...block.pincodes],
          description: block.description,
          isActive: true,
          sortOrder: block.sortOrder,
          isDemo: false,
        })
        .returning({ id: localities.id });
      if (!inserted) throw new Error(`Failed to insert block ${block.slug}`);
      blockId = inserted.id;
    }
    idBySlug.set(block.slug, blockId);
  }

  for (const zone of RAMGARH_PIN_ZONES) {
    const locId = idBySlug.get(zone.blockSlug) ?? rootId;
    await db
      .insert(deliveryZones)
      .values({
        pincode: zone.pincode,
        localityId: locId,
        areaName: zone.areaName,
        district: "Ramgarh",
        state: "Jharkhand",
        isServiceable: true,
        codAvailable: true,
        etaMinDays: zone.etaMinDays,
        etaMaxDays: zone.etaMaxDays,
        notes: `Delivery available across ${zone.areaName}, Ramgarh district (${zone.pincode}).`,
      })
      .onConflictDoUpdate({
        target: deliveryZones.pincode,
        set: {
          localityId: locId,
          areaName: zone.areaName,
          district: "Ramgarh",
          state: "Jharkhand",
          isServiceable: true,
        },
      });
  }

  // Keep seed product/seller lookups working for demo slugs mapped cleanly to real blocks
  idBySlug.set("demo-block-a", idBySlug.get("patratu")!);
  idBySlug.set("demo-block-b", idBySlug.get("gola")!);
  idBySlug.set("demo-town", idBySlug.get("chitarpur")!);

  return idBySlug;
}

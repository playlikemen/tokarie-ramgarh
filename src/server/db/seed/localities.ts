import "server-only";
import { eq } from "drizzle-orm";
import type { DbOrTx } from "@/server/db/client";
import { localities } from "@/server/db/schema/geo";

/**
 * Seeds only the root Ramgarh district plus clearly marked demo placeholders.
 * Never invents real blocks, villages, or PIN codes.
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
        pincodes: [],
        description:
          "Root district record. Add verified blocks, towns, villages, and PIN codes in /admin/localities.",
        isActive: true,
        sortOrder: 0,
        isDemo: false,
      })
      .returning({ id: localities.id });
    if (!inserted) throw new Error("Failed to insert root locality");
    rootId = inserted.id;
  }
  idBySlug.set("ramgarh", rootId);

  const demoChildren = [
    {
      name: "Demo Block A",
      slug: "demo-block-a",
      type: "block" as const,
      description: "Placeholder demo block — replace via /admin/localities.",
      sortOrder: 1,
    },
    {
      name: "Demo Block B",
      slug: "demo-block-b",
      type: "block" as const,
      description: "Placeholder demo block — replace via /admin/localities.",
      sortOrder: 2,
    },
    {
      name: "Demo Town",
      slug: "demo-town",
      type: "town" as const,
      description: "Placeholder demo town — replace via /admin/localities.",
      sortOrder: 3,
    },
  ];

  for (const child of demoChildren) {
    const [existing] = await db
      .select({ id: localities.id })
      .from(localities)
      .where(eq(localities.slug, child.slug))
      .limit(1);
    if (existing) {
      idBySlug.set(child.slug, existing.id);
    } else {
      const [inserted] = await db
        .insert(localities)
        .values({
          name: child.name,
          slug: child.slug,
          type: child.type,
          parentId: rootId,
          district: "Ramgarh",
          pincodes: [],
          description: child.description,
          isActive: true,
          sortOrder: child.sortOrder,
          isDemo: true,
        })
        .returning({ id: localities.id });
      if (!inserted) {
        throw new Error(`Failed to insert demo locality ${child.slug}`);
      }
      idBySlug.set(child.slug, inserted.id);
    }
  }

  return idBySlug;
}

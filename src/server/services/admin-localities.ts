import "server-only";
import { and, asc, eq, ne, sql } from "drizzle-orm";
import type { StaffContext } from "@/server/auth/guards";
import { db, type DbOrTx } from "@/server/db/client";
import { products, sellers, slugRedirects } from "@/server/db/schema/catalog";
import { deliveryZones, localities } from "@/server/db/schema/geo";
import { AppError } from "@/server/errors";
import { assertCan } from "@/server/rbac/can";
import { audit } from "@/server/services/audit";
import { slugify } from "@/lib/slug";
import {
  deliveryZoneUpsertSchema,
  type CreateLocalityInput,
  type DeliveryZoneUpsertInput,
  type UpdateLocalityInput,
} from "@/server/validators/admin-localities";

export interface AdminLocalityRow {
  id: string;
  name: string;
  slug: string;
  type: "block" | "town" | "village" | "locality";
  parentId: string | null;
  district: string;
  pincodes: string[];
  description: string | null;
  isActive: boolean;
  sortOrder: number;
  isDemo: boolean;
  sellerCount: number;
  productCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminDeliveryZoneRow {
  id: string;
  pincode: string;
  localityId: string | null;
  localityName: string | null;
  isServiceable: boolean;
  codAvailable: boolean;
  etaMinDays: number;
  etaMaxDays: number;
  shippingFeePaise: number | null;
  notes: string | null;
  updatedAt: Date;
}

export async function listAdminLocalities(): Promise<AdminLocalityRow[]> {
  const [locRows, sellerCounts, productCounts] = await Promise.all([
    db
      .select()
      .from(localities)
      .orderBy(asc(localities.sortOrder), asc(localities.name)),
    db
      .select({
        localityId: sellers.localityId,
        cnt: sql<number>`count(*)::int`,
      })
      .from(sellers)
      .groupBy(sellers.localityId),
    db
      .select({
        localityId: products.originLocalityId,
        cnt: sql<number>`count(*)::int`,
      })
      .from(products)
      .groupBy(products.originLocalityId),
  ]);

  const sellersMap = new Map(
    sellerCounts
      .filter((r) => r.localityId !== null)
      .map((r) => [r.localityId!, r.cnt]),
  );
  const productsMap = new Map(
    productCounts
      .filter((r) => r.localityId !== null)
      .map((r) => [r.localityId!, r.cnt]),
  );

  return locRows.map((l) => ({
    ...l,
    pincodes: l.pincodes ?? [],
    sellerCount: sellersMap.get(l.id) ?? 0,
    productCount: productsMap.get(l.id) ?? 0,
  }));
}

export async function listAdminDeliveryZones(): Promise<AdminDeliveryZoneRow[]> {
  return db
    .select({
      id: deliveryZones.id,
      pincode: deliveryZones.pincode,
      localityId: deliveryZones.localityId,
      localityName: localities.name,
      isServiceable: deliveryZones.isServiceable,
      codAvailable: deliveryZones.codAvailable,
      etaMinDays: deliveryZones.etaMinDays,
      etaMaxDays: deliveryZones.etaMaxDays,
      shippingFeePaise: deliveryZones.shippingFeePaise,
      notes: deliveryZones.notes,
      updatedAt: deliveryZones.updatedAt,
    })
    .from(deliveryZones)
    .leftJoin(localities, eq(deliveryZones.localityId, localities.id))
    .orderBy(asc(deliveryZones.pincode));
}

function normalizeOptionalText(val: string | null | undefined): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

async function isLocalitySlugTaken(
  tx: DbOrTx,
  candidateSlug: string,
  excludeId?: string,
): Promise<boolean> {
  const [existingLoc] = await tx
    .select({ id: localities.id })
    .from(localities)
    .where(
      excludeId
        ? and(eq(localities.slug, candidateSlug), ne(localities.id, excludeId))
        : eq(localities.slug, candidateSlug),
    )
    .limit(1);
  if (existingLoc) return true;

  const [existingRedirect] = await tx
    .select({ entityId: slugRedirects.entityId })
    .from(slugRedirects)
    .where(
      excludeId
        ? and(
            eq(slugRedirects.entityType, "locality"),
            eq(slugRedirects.oldSlug, candidateSlug),
            ne(slugRedirects.entityId, excludeId),
          )
        : and(
            eq(slugRedirects.entityType, "locality"),
            eq(slugRedirects.oldSlug, candidateSlug),
          ),
    )
    .limit(1);
  return Boolean(existingRedirect);
}

async function generateUniqueLocalitySlug(
  tx: DbOrTx,
  name: string,
): Promise<string> {
  const base = slugify(name) || "locality";
  if (!(await isLocalitySlugTaken(tx, base))) {
    return base;
  }
  for (let i = 2; i <= 100; i += 1) {
    const candidate = `${base}-${i}`;
    if (!(await isLocalitySlugTaken(tx, candidate))) {
      return candidate;
    }
  }
  return `${base}-${Date.now()}`;
}

async function ensureValidParentLocality(
  tx: DbOrTx,
  parentId: string | null,
  currentId?: string,
): Promise<void> {
  if (!parentId) return;
  if (currentId && parentId === currentId) {
    throw AppError.validation("A locality cannot be its own parent.", {
      parentId: ["Choose a different parent locality."],
    });
  }

  const all = await tx
    .select({ id: localities.id, parentId: localities.parentId })
    .from(localities);
  const byId = new Map(all.map((r) => [r.id, r]));
  if (!byId.has(parentId)) {
    throw AppError.validation("Selected parent locality does not exist.", {
      parentId: ["Parent locality was not found."],
    });
  }

  if (currentId) {
    let cursor: string | null = parentId;
    const visited = new Set<string>();
    while (cursor) {
      if (cursor === currentId) {
        throw AppError.validation(
          "Cannot set a descendant locality as the parent.",
          { parentId: ["Circular hierarchy is not allowed."] },
        );
      }
      if (visited.has(cursor)) break;
      visited.add(cursor);
      cursor = byId.get(cursor)?.parentId ?? null;
    }
  }
}

export async function createLocality(
  ctx: StaffContext,
  input: CreateLocalityInput,
) {
  assertCan(ctx, "localities.write");

  return db.transaction(async (tx) => {
    const parentId = normalizeOptionalText(input.parentId);
    await ensureValidParentLocality(tx, parentId);

    const explicitSlug = normalizeOptionalText(input.slug);
    let finalSlug: string;
    if (explicitSlug) {
      const cleaned = slugify(explicitSlug);
      if (!cleaned) {
        throw AppError.validation("Invalid locality slug.", {
          slug: ["Enter a valid URL slug."],
        });
      }
      if (await isLocalitySlugTaken(tx, cleaned)) {
        throw AppError.conflict("A locality with this slug already exists.");
      }
      finalSlug = cleaned;
    } else {
      finalSlug = await generateUniqueLocalitySlug(tx, input.name);
    }

    const uniquePincodes = Array.from(
      new Set(input.pincodes.map((p) => p.trim()).filter(Boolean)),
    );

    const [created] = await tx
      .insert(localities)
      .values({
        name: input.name.trim(),
        slug: finalSlug,
        type: input.type,
        parentId,
        district: input.district.trim(),
        pincodes: uniquePincodes,
        description: normalizeOptionalText(input.description),
        isActive: input.isActive,
        sortOrder: input.sortOrder,
        isDemo: input.isDemo,
      })
      .returning();

    if (!created) {
      throw AppError.internal("Failed to create locality.");
    }

    await audit(tx, ctx, {
      action: "locality.create",
      entityType: "locality",
      entityId: created.id,
      after: {
        id: created.id,
        name: created.name,
        slug: created.slug,
        type: created.type,
        parentId: created.parentId,
        isActive: created.isActive,
        isDemo: created.isDemo,
      },
    });

    return created;
  });
}

export async function updateLocality(
  ctx: StaffContext,
  input: UpdateLocalityInput,
) {
  assertCan(ctx, "localities.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(localities)
      .where(eq(localities.id, input.id))
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Locality not found.");
    }

    const parentId = normalizeOptionalText(input.parentId);
    await ensureValidParentLocality(tx, parentId, existing.id);

    const newSlug = slugify(input.slug);
    if (!newSlug) {
      throw AppError.validation("Invalid locality slug.", {
        slug: ["Enter a valid URL slug."],
      });
    }

    if (newSlug !== existing.slug) {
      if (await isLocalitySlugTaken(tx, newSlug, existing.id)) {
        throw AppError.conflict("Another locality already uses this slug.");
      }

      await tx
        .delete(slugRedirects)
        .where(
          and(
            eq(slugRedirects.entityType, "locality"),
            eq(slugRedirects.oldSlug, newSlug),
            eq(slugRedirects.entityId, existing.id),
          ),
        );

      await tx
        .insert(slugRedirects)
        .values({
          oldSlug: existing.slug,
          entityType: "locality",
          entityId: existing.id,
        })
        .onConflictDoNothing();
    }

    const uniquePincodes = Array.from(
      new Set(input.pincodes.map((p) => p.trim()).filter(Boolean)),
    );

    const [updated] = await tx
      .update(localities)
      .set({
        name: input.name.trim(),
        slug: newSlug,
        type: input.type,
        parentId,
        district: input.district.trim(),
        pincodes: uniquePincodes,
        description: normalizeOptionalText(input.description),
        isActive: input.isActive,
        sortOrder: input.sortOrder,
        isDemo: input.isDemo,
        updatedAt: new Date(),
      })
      .where(eq(localities.id, existing.id))
      .returning();

    if (!updated) {
      throw AppError.internal("Failed to update locality.");
    }

    await audit(tx, ctx, {
      action: "locality.update",
      entityType: "locality",
      entityId: existing.id,
      before: {
        name: existing.name,
        slug: existing.slug,
        type: existing.type,
        parentId: existing.parentId,
        isActive: existing.isActive,
      },
      after: {
        name: updated.name,
        slug: updated.slug,
        type: updated.type,
        parentId: updated.parentId,
        isActive: updated.isActive,
      },
    });

    return { locality: updated, previousSlug: existing.slug };
  });
}

export async function deleteLocality(ctx: StaffContext, id: string) {
  assertCan(ctx, "localities.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(localities)
      .where(eq(localities.id, id))
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Locality not found.");
    }

    const [child] = await tx
      .select({ id: localities.id })
      .from(localities)
      .where(eq(localities.parentId, id))
      .limit(1);
    if (child) {
      throw AppError.conflict(
        "Cannot delete a locality that still has child localities. Reassign or delete child localities first.",
      );
    }

    await tx.delete(localities).where(eq(localities.id, id));
    await tx
      .delete(slugRedirects)
      .where(
        and(
          eq(slugRedirects.entityType, "locality"),
          eq(slugRedirects.entityId, id),
        ),
      );

    await audit(tx, ctx, {
      action: "locality.delete",
      entityType: "locality",
      entityId: existing.id,
      before: {
        name: existing.name,
        slug: existing.slug,
        type: existing.type,
      },
    });

    return { id: existing.id, slug: existing.slug };
  });
}

export async function saveDeliveryZone(
  ctx: StaffContext,
  input: DeliveryZoneUpsertInput,
) {
  assertCan(ctx, "localities.write");

  return db.transaction(async (tx) => {
    const localityId = normalizeOptionalText(input.localityId);
    if (localityId) {
      const [loc] = await tx
        .select({ id: localities.id })
        .from(localities)
        .where(eq(localities.id, localityId))
        .limit(1);
      if (!loc) {
        throw AppError.validation("Selected locality does not exist.", {
          localityId: ["Locality was not found."],
        });
      }
    }

    const cleanNotes = normalizeOptionalText(input.notes);
    const feePaise =
      input.shippingFeePaise === undefined ? null : input.shippingFeePaise;

    if (input.id) {
      const [existing] = await tx
        .select()
        .from(deliveryZones)
        .where(eq(deliveryZones.id, input.id))
        .limit(1);
      if (!existing) {
        throw AppError.notFound("Delivery zone not found.");
      }

      if (input.pincode !== existing.pincode) {
        const [conflict] = await tx
          .select({ id: deliveryZones.id })
          .from(deliveryZones)
          .where(
            and(
              eq(deliveryZones.pincode, input.pincode),
              ne(deliveryZones.id, existing.id),
            ),
          )
          .limit(1);
        if (conflict) {
          throw AppError.conflict("A delivery zone for this PIN code already exists.");
        }
      }

      const [updated] = await tx
        .update(deliveryZones)
        .set({
          pincode: input.pincode,
          localityId,
          isServiceable: input.isServiceable,
          codAvailable: input.codAvailable,
          etaMinDays: input.etaMinDays,
          etaMaxDays: input.etaMaxDays,
          shippingFeePaise: feePaise,
          notes: cleanNotes,
          updatedAt: new Date(),
        })
        .where(eq(deliveryZones.id, existing.id))
        .returning();

      if (!updated) {
        throw AppError.internal("Failed to update delivery zone.");
      }

      await audit(tx, ctx, {
        action: "delivery_zone.update",
        entityType: "delivery_zone",
        entityId: updated.id,
        before: existing,
        after: updated,
      });

      return updated;
    }

    const [conflict] = await tx
      .select({ id: deliveryZones.id })
      .from(deliveryZones)
      .where(eq(deliveryZones.pincode, input.pincode))
      .limit(1);
    if (conflict) {
      throw AppError.conflict(
        `A delivery zone for PIN ${input.pincode} already exists. Edit the existing row instead.`,
      );
    }

    const [created] = await tx
      .insert(deliveryZones)
      .values({
        pincode: input.pincode,
        localityId,
        isServiceable: input.isServiceable,
        codAvailable: input.codAvailable,
        etaMinDays: input.etaMinDays,
        etaMaxDays: input.etaMaxDays,
        shippingFeePaise: feePaise,
        notes: cleanNotes,
      })
      .returning();

    if (!created) {
      throw AppError.internal("Failed to create delivery zone.");
    }

    await audit(tx, ctx, {
      action: "delivery_zone.create",
      entityType: "delivery_zone",
      entityId: created.id,
      after: created,
    });

    return created;
  });
}

export async function deleteDeliveryZone(ctx: StaffContext, id: string) {
  assertCan(ctx, "localities.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(deliveryZones)
      .where(eq(deliveryZones.id, id))
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Delivery zone not found.");
    }

    await tx.delete(deliveryZones).where(eq(deliveryZones.id, id));

    await audit(tx, ctx, {
      action: "delivery_zone.delete",
      entityType: "delivery_zone",
      entityId: existing.id,
      before: existing,
    });

    return { id: existing.id };
  });
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCsvBoolean(raw: string, fieldName: string): boolean {
  const norm = raw.trim().toLowerCase();
  if (norm === "true" || norm === "1" || norm === "yes") return true;
  if (norm === "false" || norm === "0" || norm === "no") return false;
  throw new Error(`${fieldName} must be true/false or 1/0`);
}

function parseCsvInt(raw: string, fieldName: string): number {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) {
    throw new Error(`${fieldName} must be an integer`);
  }
  return Number.parseInt(trimmed, 10);
}

export interface BulkImportZonesResult {
  totalRows: number;
  importedCount: number;
  createdCount: number;
  updatedCount: number;
  errors: Array<{ row: number; pincode?: string; message: string }>;
}

export async function bulkImportDeliveryZones(
  ctx: StaffContext,
  csvText: string,
): Promise<BulkImportZonesResult> {
  assertCan(ctx, "localities.write");

  const rawLines = csvText
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (rawLines.length < 2) {
    throw AppError.validation(
      "CSV must include a header row and at least one data row.",
    );
  }

  const headerCols = splitCsvLine(rawLines[0]!).map((h) => h.toLowerCase());
  const requiredHeaders = [
    "pincode",
    "isserviceable",
    "codavailable",
    "etamindays",
    "etamaxdays",
    "shippingfeepaise",
  ];

  const colIdx = new Map<string, number>();
  headerCols.forEach((col, i) => colIdx.set(col, i));

  const missingHeaders = requiredHeaders.filter((h) => !colIdx.has(h));
  if (missingHeaders.length > 0) {
    throw AppError.validation(
      `Invalid CSV header. Expected: pincode,isServiceable,codAvailable,etaMinDays,etaMaxDays,shippingFeePaise`,
    );
  }

  const errors: Array<{ row: number; pincode?: string; message: string }> = [];
  const parsedRows: DeliveryZoneUpsertInput[] = [];

  for (let i = 1; i < rawLines.length; i += 1) {
    const rowNumber = i + 1;
    const cols = splitCsvLine(rawLines[i]!);
    const getCol = (name: string) => cols[colIdx.get(name) ?? -1] ?? "";

    const pincodeRaw = getCol("pincode");
    try {
      const feeRaw = getCol("shippingfeepaise");
      const notesIdx = colIdx.get("notes");
      const notesRaw = notesIdx !== undefined ? (cols[notesIdx] ?? "") : "";

      const candidate = {
        pincode: pincodeRaw,
        isServiceable: parseCsvBoolean(getCol("isserviceable"), "isServiceable"),
        codAvailable: parseCsvBoolean(getCol("codavailable"), "codAvailable"),
        etaMinDays: parseCsvInt(getCol("etamindays"), "etaMinDays"),
        etaMaxDays: parseCsvInt(getCol("etamaxdays"), "etaMaxDays"),
        shippingFeePaise:
          feeRaw === "" ? null : parseCsvInt(feeRaw, "shippingFeePaise"),
        notes: notesRaw || null,
      };

      const validated = deliveryZoneUpsertSchema.safeParse(candidate);
      if (!validated.success) {
        const msg = validated.error.issues.map((iss) => iss.message).join("; ");
        errors.push({ row: rowNumber, pincode: pincodeRaw || undefined, message: msg });
        continue;
      }

      parsedRows.push(validated.data);
    } catch (err) {
      errors.push({
        row: rowNumber,
        pincode: pincodeRaw || undefined,
        message: err instanceof Error ? err.message : "Invalid row format",
      });
    }
  }

  let createdCount = 0;
  let updatedCount = 0;

  if (parsedRows.length > 0) {
    await db.transaction(async (tx) => {
      for (const row of parsedRows) {
        const [existing] = await tx
          .select({ id: deliveryZones.id })
          .from(deliveryZones)
          .where(eq(deliveryZones.pincode, row.pincode))
          .limit(1);

        if (existing) {
          await tx
            .update(deliveryZones)
            .set({
              isServiceable: row.isServiceable,
              codAvailable: row.codAvailable,
              etaMinDays: row.etaMinDays,
              etaMaxDays: row.etaMaxDays,
              shippingFeePaise: row.shippingFeePaise ?? null,
              notes: normalizeOptionalText(row.notes),
              updatedAt: new Date(),
            })
            .where(eq(deliveryZones.id, existing.id));
          updatedCount += 1;
        } else {
          await tx.insert(deliveryZones).values({
            pincode: row.pincode,
            isServiceable: row.isServiceable,
            codAvailable: row.codAvailable,
            etaMinDays: row.etaMinDays,
            etaMaxDays: row.etaMaxDays,
            shippingFeePaise: row.shippingFeePaise ?? null,
            notes: normalizeOptionalText(row.notes),
          });
          createdCount += 1;
        }
      }

      await audit(tx, ctx, {
        action: "delivery_zone.bulk_import",
        entityType: "delivery_zone",
        entityId: "bulk_import",
        after: {
          importedCount: parsedRows.length,
          createdCount,
          updatedCount,
          errorCount: errors.length,
        },
      });
    });
  }

  return {
    totalRows: rawLines.length - 1,
    importedCount: parsedRows.length,
    createdCount,
    updatedCount,
    errors,
  };
}

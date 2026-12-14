import "server-only";
import { and, asc, desc, eq, ilike, isNull, ne, or, sql, type SQL } from "drizzle-orm";
import type { StaffContext } from "@/server/auth/guards";
import { db, type DbOrTx } from "@/server/db/client";
import {
  products,
  productVariants,
  sellers,
  sellerSubmissions,
  slugRedirects,
} from "@/server/db/schema/catalog";
import { localities } from "@/server/db/schema/geo";
import { inventory } from "@/server/db/schema/inventory";
import { AppError } from "@/server/errors";
import { assertCan } from "@/server/rbac/can";
import { audit } from "@/server/services/audit";
import { slugify } from "@/lib/slug";
import type {
  ApproveSubmissionInput,
  CreateSellerInput,
  RejectSubmissionInput,
  ToggleSellerStatusInput,
  UpdateSellerInput,
  VerifySellerInput,
} from "@/server/validators/admin-sellers";

export interface AdminSellerRow {
  id: string;
  slug: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  email: string | null;
  localityId: string | null;
  localityName: string | null;
  pincode: string | null;
  profileImageUrl: string | null;
  logoUrl: string | null;
  status: "pending" | "active" | "inactive";
  verification: "unverified" | "verified" | "rejected";
  verifiedAt: Date | null;
  isFeatured: boolean;
  isDemo: boolean;
  productCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListAdminSellersParams {
  q?: string;
  status?: "all" | "pending" | "active" | "inactive";
  verification?: "all" | "unverified" | "verified" | "rejected";
  isDemo?: "all" | "true" | "false";
  sort?: "createdAt" | "businessName" | "status" | "verification";
  sortDir?: "asc" | "desc";
  page?: number;
  pageSize?: number;
}

export async function listAdminLocalityOptions(): Promise<
  Array<{ id: string; name: string; type: string; district: string; isDemo: boolean }>
> {
  return db
    .select({
      id: localities.id,
      name: localities.name,
      type: localities.type,
      district: localities.district,
      isDemo: localities.isDemo,
    })
    .from(localities)
    .orderBy(asc(localities.sortOrder), asc(localities.name));
}

export async function listAdminSellers(params: ListAdminSellersParams = {}) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));
  const offset = (page - 1) * pageSize;

  const conditions: SQL[] = [];
  const q = params.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    const match = or(
      ilike(sellers.businessName, pattern),
      ilike(sellers.contactPerson, pattern),
      ilike(sellers.phone, pattern),
      ilike(sellers.email, pattern),
      ilike(sellers.slug, pattern),
    );
    if (match) conditions.push(match);
  }
  if (params.status && params.status !== "all") {
    conditions.push(eq(sellers.status, params.status));
  }
  if (params.verification && params.verification !== "all") {
    conditions.push(eq(sellers.verification, params.verification));
  }
  if (params.isDemo === "true") {
    conditions.push(eq(sellers.isDemo, true));
  } else if (params.isDemo === "false") {
    conditions.push(eq(sellers.isDemo, false));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const dirFn = params.sortDir === "asc" ? asc : desc;
  const orderCol = (() => {
    switch (params.sort) {
      case "businessName":
        return dirFn(sellers.businessName);
      case "status":
        return dirFn(sellers.status);
      case "verification":
        return dirFn(sellers.verification);
      case "createdAt":
      default:
        return dirFn(sellers.createdAt);
    }
  })();

  const [{ cnt: total }] = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(sellers)
    .where(whereClause);

  const rows = await db
    .select({
      id: sellers.id,
      slug: sellers.slug,
      businessName: sellers.businessName,
      contactPerson: sellers.contactPerson,
      phone: sellers.phone,
      email: sellers.email,
      localityId: sellers.localityId,
      localityName: localities.name,
      pincode: sellers.pincode,
      profileImageUrl: sellers.profileImageUrl,
      logoUrl: sellers.logoUrl,
      status: sellers.status,
      verification: sellers.verification,
      verifiedAt: sellers.verifiedAt,
      isFeatured: sellers.isFeatured,
      isDemo: sellers.isDemo,
      productCount: sql<number>`count(${products.id})::int`,
      createdAt: sellers.createdAt,
      updatedAt: sellers.updatedAt,
    })
    .from(sellers)
    .leftJoin(localities, eq(sellers.localityId, localities.id))
    .leftJoin(
      products,
      and(eq(products.sellerId, sellers.id), isNull(products.archivedAt)),
    )
    .where(whereClause)
    .groupBy(sellers.id, localities.name)
    .orderBy(orderCol, asc(sellers.businessName))
    .limit(pageSize)
    .offset(offset);

  return {
    rows: rows satisfies AdminSellerRow[],
    total,
    page,
    pageSize,
  };
}

export async function getAdminSellerById(id: string) {
  const [seller] = await db
    .select({
      id: sellers.id,
      slug: sellers.slug,
      businessName: sellers.businessName,
      contactPerson: sellers.contactPerson,
      phone: sellers.phone,
      email: sellers.email,
      description: sellers.description,
      story: sellers.story,
      addressLine: sellers.addressLine,
      localityId: sellers.localityId,
      localityName: localities.name,
      pincode: sellers.pincode,
      profileImageUrl: sellers.profileImageUrl,
      logoUrl: sellers.logoUrl,
      status: sellers.status,
      verification: sellers.verification,
      verifiedAt: sellers.verifiedAt,
      isFeatured: sellers.isFeatured,
      isDemo: sellers.isDemo,
      userId: sellers.userId,
      createdAt: sellers.createdAt,
      updatedAt: sellers.updatedAt,
    })
    .from(sellers)
    .leftJoin(localities, eq(sellers.localityId, localities.id))
    .where(eq(sellers.id, id))
    .limit(1);

  if (!seller) return null;

  const sellerProducts = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      status: products.status,
      minPricePaise: products.minPricePaise,
      maxMrpPaise: products.maxMrpPaise,
      isFeatured: products.isFeatured,
      archivedAt: products.archivedAt,
      createdAt: products.createdAt,
      availableStock: sql<number>`coalesce(sum(greatest(0, ${inventory.onHand} - ${inventory.reserved})), 0)::int`,
    })
    .from(products)
    .leftJoin(
      productVariants,
      and(eq(productVariants.productId, products.id), eq(productVariants.isActive, true)),
    )
    .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
    .where(eq(products.sellerId, seller.id))
    .groupBy(products.id)
    .orderBy(desc(products.createdAt));

  const localityOptions = await listAdminLocalityOptions();

  return {
    seller,
    products: sellerProducts,
    localities: localityOptions,
  };
}

function normalizeOptionalText(val: string | null | undefined): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

async function isSellerSlugTaken(
  tx: DbOrTx,
  candidateSlug: string,
  excludeSellerId?: string,
): Promise<boolean> {
  const [existingSeller] = await tx
    .select({ id: sellers.id })
    .from(sellers)
    .where(
      excludeSellerId
        ? and(eq(sellers.slug, candidateSlug), ne(sellers.id, excludeSellerId))
        : eq(sellers.slug, candidateSlug),
    )
    .limit(1);
  if (existingSeller) return true;

  const [existingRedirect] = await tx
    .select({ entityId: slugRedirects.entityId })
    .from(slugRedirects)
    .where(
      excludeSellerId
        ? and(
            eq(slugRedirects.entityType, "seller"),
            eq(slugRedirects.oldSlug, candidateSlug),
            ne(slugRedirects.entityId, excludeSellerId),
          )
        : and(
            eq(slugRedirects.entityType, "seller"),
            eq(slugRedirects.oldSlug, candidateSlug),
          ),
    )
    .limit(1);
  return Boolean(existingRedirect);
}

async function generateUniqueSellerSlug(
  tx: DbOrTx,
  businessName: string,
  excludeSellerId?: string,
): Promise<string> {
  const base = slugify(businessName) || "seller";
  if (!(await isSellerSlugTaken(tx, base, excludeSellerId))) {
    return base;
  }
  for (let i = 2; i <= 100; i += 1) {
    const candidate = `${base}-${i}`;
    if (!(await isSellerSlugTaken(tx, candidate, excludeSellerId))) {
      return candidate;
    }
  }
  return `${base}-${Date.now()}`;
}

async function validateLocalityExists(
  tx: DbOrTx,
  localityId: string | null,
): Promise<void> {
  if (!localityId) return;
  const [loc] = await tx
    .select({ id: localities.id })
    .from(localities)
    .where(eq(localities.id, localityId))
    .limit(1);
  if (!loc) {
    throw AppError.validation("Selected locality does not exist.", {
      localityId: ["Selected locality was not found."],
    });
  }
}

export async function createSeller(
  ctx: StaffContext,
  input: CreateSellerInput,
) {
  assertCan(ctx, "sellers.write");

  return db.transaction(async (tx) => {
    const localityId = normalizeOptionalText(input.localityId);
    await validateLocalityExists(tx, localityId);

    const explicitSlug = normalizeOptionalText(input.slug);
    let finalSlug: string;
    if (explicitSlug) {
      const cleaned = slugify(explicitSlug);
      if (!cleaned) {
        throw AppError.validation("Invalid seller slug.", {
          slug: ["Enter a valid URL slug."],
        });
      }
      if (await isSellerSlugTaken(tx, cleaned)) {
        throw AppError.conflict("A seller with this slug already exists.");
      }
      finalSlug = cleaned;
    } else {
      finalSlug = await generateUniqueSellerSlug(tx, input.businessName);
    }

    const email = normalizeOptionalText(input.email)?.toLowerCase() ?? null;
    const [created] = await tx
      .insert(sellers)
      .values({
        slug: finalSlug,
        businessName: input.businessName.trim(),
        contactPerson: input.contactPerson.trim(),
        phone: input.phone.trim(),
        email,
        description: normalizeOptionalText(input.description),
        story: normalizeOptionalText(input.story),
        addressLine: normalizeOptionalText(input.addressLine),
        localityId,
        pincode: normalizeOptionalText(input.pincode),
        profileImageUrl: normalizeOptionalText(input.profileImageUrl),
        logoUrl: normalizeOptionalText(input.logoUrl),
        status: input.status,
        verification: input.verification,
        verifiedAt: input.verification === "verified" ? new Date() : null,
        isFeatured: input.isFeatured,
        isDemo: input.isDemo,
      })
      .returning();

    if (!created) {
      throw AppError.internal("Failed to create seller.");
    }

    await audit(tx, ctx, {
      action: "seller.create",
      entityType: "seller",
      entityId: created.id,
      after: {
        id: created.id,
        slug: created.slug,
        businessName: created.businessName,
        status: created.status,
        verification: created.verification,
        isFeatured: created.isFeatured,
        isDemo: created.isDemo,
      },
    });

    return created;
  });
}

export async function updateSeller(
  ctx: StaffContext,
  input: UpdateSellerInput,
) {
  assertCan(ctx, "sellers.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(sellers)
      .where(eq(sellers.id, input.id))
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Seller not found.");
    }

    const localityId = normalizeOptionalText(input.localityId);
    await validateLocalityExists(tx, localityId);

    const newSlug = slugify(input.slug);
    if (!newSlug) {
      throw AppError.validation("Invalid seller slug.", {
        slug: ["Enter a valid URL slug."],
      });
    }

    if (newSlug !== existing.slug) {
      if (await isSellerSlugTaken(tx, newSlug, existing.id)) {
        throw AppError.conflict("Another seller already uses this slug.");
      }

      // Allow reverting back to a slug that previously redirected to this seller
      await tx
        .delete(slugRedirects)
        .where(
          and(
            eq(slugRedirects.entityType, "seller"),
            eq(slugRedirects.oldSlug, newSlug),
            eq(slugRedirects.entityId, existing.id),
          ),
        );

      await tx
        .insert(slugRedirects)
        .values({
          oldSlug: existing.slug,
          entityType: "seller",
          entityId: existing.id,
        })
        .onConflictDoNothing();
    }

    const nextVerifiedAt =
      input.verification === "verified"
        ? existing.verification === "verified"
          ? existing.verifiedAt ?? new Date()
          : new Date()
        : null;

    const email = normalizeOptionalText(input.email)?.toLowerCase() ?? null;
    const [updated] = await tx
      .update(sellers)
      .set({
        slug: newSlug,
        businessName: input.businessName.trim(),
        contactPerson: input.contactPerson.trim(),
        phone: input.phone.trim(),
        email,
        description: normalizeOptionalText(input.description),
        story: normalizeOptionalText(input.story),
        addressLine: normalizeOptionalText(input.addressLine),
        localityId,
        pincode: normalizeOptionalText(input.pincode),
        profileImageUrl: normalizeOptionalText(input.profileImageUrl),
        logoUrl: normalizeOptionalText(input.logoUrl),
        status: input.status,
        verification: input.verification,
        verifiedAt: nextVerifiedAt,
        isFeatured: input.isFeatured,
        isDemo: input.isDemo,
        updatedAt: new Date(),
      })
      .where(eq(sellers.id, existing.id))
      .returning();

    if (!updated) {
      throw AppError.internal("Failed to update seller.");
    }

    await audit(tx, ctx, {
      action: "seller.update",
      entityType: "seller",
      entityId: existing.id,
      before: {
        slug: existing.slug,
        businessName: existing.businessName,
        status: existing.status,
        verification: existing.verification,
        localityId: existing.localityId,
        isFeatured: existing.isFeatured,
        isDemo: existing.isDemo,
      },
      after: {
        slug: updated.slug,
        businessName: updated.businessName,
        status: updated.status,
        verification: updated.verification,
        localityId: updated.localityId,
        isFeatured: updated.isFeatured,
        isDemo: updated.isDemo,
      },
    });

    return {
      seller: updated,
      previousSlug: existing.slug,
    };
  });
}

export async function verifySeller(
  ctx: StaffContext,
  input: VerifySellerInput,
) {
  assertCan(ctx, "sellers.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(sellers)
      .where(eq(sellers.id, input.id))
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Seller not found.");
    }

    const verifiedAt = input.verification === "verified" ? new Date() : null;
    const [updated] = await tx
      .update(sellers)
      .set({
        verification: input.verification,
        verifiedAt,
        updatedAt: new Date(),
      })
      .where(eq(sellers.id, existing.id))
      .returning();

    if (!updated) {
      throw AppError.internal("Failed to update seller verification.");
    }

    await audit(tx, ctx, {
      action: `seller.verification_${input.verification}`,
      entityType: "seller",
      entityId: existing.id,
      before: {
        verification: existing.verification,
        verifiedAt: existing.verifiedAt,
      },
      after: {
        verification: updated.verification,
        verifiedAt: updated.verifiedAt,
        note: normalizeOptionalText(input.note),
      },
    });

    return updated;
  });
}

export async function toggleSellerStatus(
  ctx: StaffContext,
  input: ToggleSellerStatusInput,
) {
  assertCan(ctx, "sellers.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(sellers)
      .where(eq(sellers.id, input.id))
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Seller not found.");
    }

    const [updated] = await tx
      .update(sellers)
      .set({
        status: input.status,
        updatedAt: new Date(),
      })
      .where(eq(sellers.id, existing.id))
      .returning();

    if (!updated) {
      throw AppError.internal("Failed to update seller status.");
    }

    await audit(tx, ctx, {
      action: "seller.status_change",
      entityType: "seller",
      entityId: existing.id,
      before: { status: existing.status },
      after: { status: updated.status },
    });

    return updated;
  });
}

export interface AdminSubmissionRow {
  id: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  email: string | null;
  sellerCategory: string | null;
  registrationNumber: string | null;
  certificationType: string | null;
  certificationNumber: string | null;
  localityText: string;
  localityId: string | null;
  localityName: string | null;
  pincode: string | null;
  productSummary: string;
  categoryHint: string | null;
  message: string | null;
  imageUrls: string[];
  status: "pending" | "approved" | "rejected";
  reviewedAt: Date | null;
  reviewNotes: string | null;
  createdSellerId: string | null;
  createdSellerName: string | null;
  createdAt: Date;
}

export async function listSellerSubmissions(params: {
  status?: "all" | "pending" | "approved" | "rejected";
  page?: number;
  pageSize?: number;
} = {}) {
  const status = params.status ?? "pending";
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));
  const offset = (page - 1) * pageSize;

  const whereClause =
    status === "all" ? undefined : eq(sellerSubmissions.status, status);

  const [countRows, statusCounts, rows] = await Promise.all([
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(sellerSubmissions)
      .where(whereClause),
    db
      .select({
        status: sellerSubmissions.status,
        cnt: sql<number>`count(*)::int`,
      })
      .from(sellerSubmissions)
      .groupBy(sellerSubmissions.status),
    db
      .select({
        id: sellerSubmissions.id,
        businessName: sellerSubmissions.businessName,
        contactPerson: sellerSubmissions.contactPerson,
        phone: sellerSubmissions.phone,
        email: sellerSubmissions.email,
        sellerCategory: sellerSubmissions.sellerCategory,
        registrationNumber: sellerSubmissions.registrationNumber,
        certificationType: sellerSubmissions.certificationType,
        certificationNumber: sellerSubmissions.certificationNumber,
        localityText: sellerSubmissions.localityText,
        localityId: sellerSubmissions.localityId,
        localityName: localities.name,
        pincode: sellerSubmissions.pincode,
        productSummary: sellerSubmissions.productSummary,
        categoryHint: sellerSubmissions.categoryHint,
        message: sellerSubmissions.message,
        imageUrls: sellerSubmissions.imageUrls,
        status: sellerSubmissions.status,
        reviewedAt: sellerSubmissions.reviewedAt,
        reviewNotes: sellerSubmissions.reviewNotes,
        createdSellerId: sellerSubmissions.createdSellerId,
        createdSellerName: sellers.businessName,
        createdAt: sellerSubmissions.createdAt,
      })
      .from(sellerSubmissions)
      .leftJoin(localities, eq(sellerSubmissions.localityId, localities.id))
      .leftJoin(sellers, eq(sellerSubmissions.createdSellerId, sellers.id))
      .where(whereClause)
      .orderBy(desc(sellerSubmissions.createdAt))
      .limit(pageSize)
      .offset(offset),
  ]);

  const counts = {
    pending: 0,
    approved: 0,
    rejected: 0,
  };
  for (const row of statusCounts) {
    counts[row.status] = row.cnt;
  }

  return {
    rows: rows satisfies AdminSubmissionRow[],
    total: countRows[0]?.cnt ?? 0,
    counts,
    page,
    pageSize,
  };
}

export async function approveSellerSubmission(
  ctx: StaffContext,
  input: ApproveSubmissionInput,
) {
  assertCan(ctx, "sellers.write");

  return db.transaction(async (tx) => {
    const [sub] = await tx
      .select()
      .from(sellerSubmissions)
      .where(eq(sellerSubmissions.id, input.id))
      .limit(1);

    if (!sub) {
      throw AppError.notFound("Seller submission not found.");
    }
    if (sub.status !== "pending") {
      throw AppError.conflict("Only pending submissions can be approved.");
    }

    const sellerSlug = await generateUniqueSellerSlug(tx, sub.businessName);
    const [createdSeller] = await tx
      .insert(sellers)
      .values({
        slug: sellerSlug,
        businessName: sub.businessName,
        contactPerson: sub.contactPerson,
        phone: sub.phone,
        email: sub.email,
        description: sub.productSummary,
        story: sub.message,
        localityId: sub.localityId,
        pincode: sub.pincode,
        profileImageUrl: sub.imageUrls[0] ?? null,
        status: "pending",
        verification: "unverified",
        isFeatured: false,
        isDemo: false,
      })
      .returning();

    if (!createdSeller) {
      throw AppError.internal("Failed to create pending seller profile.");
    }

    const notes = normalizeOptionalText(input.reviewNotes);
    await tx
      .update(sellerSubmissions)
      .set({
        status: "approved",
        reviewedBy: ctx.user.id,
        reviewedAt: new Date(),
        reviewNotes: notes,
        createdSellerId: createdSeller.id,
        updatedAt: new Date(),
      })
      .where(eq(sellerSubmissions.id, sub.id));

    await audit(tx, ctx, {
      action: "seller_submission.approve",
      entityType: "seller_submission",
      entityId: sub.id,
      before: { status: sub.status, createdSellerId: sub.createdSellerId },
      after: {
        status: "approved",
        createdSellerId: createdSeller.id,
        sellerSlug: createdSeller.slug,
        reviewNotes: notes,
      },
    });

    return {
      submissionId: sub.id,
      createdSellerId: createdSeller.id,
      createdSellerSlug: createdSeller.slug,
    };
  });
}

export async function rejectSellerSubmission(
  ctx: StaffContext,
  input: RejectSubmissionInput,
) {
  assertCan(ctx, "sellers.write");

  return db.transaction(async (tx) => {
    const [sub] = await tx
      .select()
      .from(sellerSubmissions)
      .where(eq(sellerSubmissions.id, input.id))
      .limit(1);

    if (!sub) {
      throw AppError.notFound("Seller submission not found.");
    }
    if (sub.status !== "pending") {
      throw AppError.conflict("Only pending submissions can be rejected.");
    }

    const notes = input.reviewNotes.trim();
    await tx
      .update(sellerSubmissions)
      .set({
        status: "rejected",
        reviewedBy: ctx.user.id,
        reviewedAt: new Date(),
        reviewNotes: notes,
        updatedAt: new Date(),
      })
      .where(eq(sellerSubmissions.id, sub.id));

    await audit(tx, ctx, {
      action: "seller_submission.reject",
      entityType: "seller_submission",
      entityId: sub.id,
      before: { status: sub.status },
      after: { status: "rejected", reviewNotes: notes },
    });

    return { submissionId: sub.id };
  });
}

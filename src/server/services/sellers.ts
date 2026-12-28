import "server-only";
import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/server/db/client";
import { products, sellers, sellerSubmissions, slugRedirects } from "@/server/db/schema/catalog";
import { localities } from "@/server/db/schema/geo";
import { hashIp, log } from "@/server/log";
import type { SellerSubmissionInput } from "@/server/validators/seller-submission";
import { hydrateProductCards, type ProductCardItem } from "./catalog";

export interface PublicSellerCard {
  id: string;
  slug: string;
  businessName: string;
  description: string | null;
  story: string | null;
  profileImageUrl: string | null;
  logoUrl: string | null;
  verification: "unverified" | "verified" | "rejected";
  isFeatured: boolean;
  isDemo: boolean;
  localityName: string | null;
  localitySlug: string | null;
  productCount: number;
}

export async function listFeaturedSellers(
  limit = 4,
): Promise<PublicSellerCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("sellers", "homepage");

  const rows = await db
    .select({
      id: sellers.id,
      slug: sellers.slug,
      businessName: sellers.businessName,
      description: sellers.description,
      story: sellers.story,
      profileImageUrl: sellers.profileImageUrl,
      logoUrl: sellers.logoUrl,
      verification: sellers.verification,
      isFeatured: sellers.isFeatured,
      isDemo: sellers.isDemo,
      localityName: localities.name,
      localitySlug: localities.slug,
      productCount: sql<number>`count(${products.id})::int`,
    })
    .from(sellers)
    .leftJoin(localities, eq(sellers.localityId, localities.id))
    .leftJoin(
      products,
      and(
        eq(products.sellerId, sellers.id),
        eq(products.status, "active"),
        isNull(products.archivedAt),
      ),
    )
    .where(and(eq(sellers.status, "active"), eq(sellers.isFeatured, true)))
    .groupBy(sellers.id, localities.name, localities.slug)
    .orderBy(desc(sellers.verification), asc(sellers.businessName))
    .limit(limit);

  return rows;
}

export async function listSellersByIds(
  ids: string[],
): Promise<PublicSellerCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("sellers", "homepage");

  if (ids.length === 0) return [];

  const rows = await db
    .select({
      id: sellers.id,
      slug: sellers.slug,
      businessName: sellers.businessName,
      description: sellers.description,
      story: sellers.story,
      profileImageUrl: sellers.profileImageUrl,
      logoUrl: sellers.logoUrl,
      verification: sellers.verification,
      isFeatured: sellers.isFeatured,
      isDemo: sellers.isDemo,
      localityName: localities.name,
      localitySlug: localities.slug,
      productCount: sql<number>`count(${products.id})::int`,
    })
    .from(sellers)
    .leftJoin(localities, eq(sellers.localityId, localities.id))
    .leftJoin(
      products,
      and(
        eq(products.sellerId, sellers.id),
        eq(products.status, "active"),
        isNull(products.archivedAt),
      ),
    )
    .where(and(eq(sellers.status, "active"), inArray(sellers.id, ids)))
    .groupBy(sellers.id, localities.name, localities.slug);

  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids
    .map((id) => byId.get(id))
    .filter((r): r is PublicSellerCard => Boolean(r));
}

export interface LocalitySummary {
  id: string;
  name: string;
  slug: string;
  type: "block" | "town" | "village" | "locality";
  isDemo: boolean;
  productCount: number;
}

/**
 * Returns only active localities that actually have active products (via origin or seller locality).
 */
export async function listLocalitiesWithProducts(): Promise<LocalitySummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("localities", "products", "sellers");

  const rows = await db
    .select({
      id: localities.id,
      name: localities.name,
      slug: localities.slug,
      type: localities.type,
      isDemo: localities.isDemo,
      sortOrder: localities.sortOrder,
      productCount: sql<number>`count(distinct ${products.id})::int`,
    })
    .from(localities)
    .leftJoin(sellers, eq(sellers.localityId, localities.id))
    .innerJoin(
      products,
      and(
        eq(products.status, "active"),
        isNull(products.archivedAt),
        sql`(${products.originLocalityId} = ${localities.id} OR ${products.sellerId} = ${sellers.id})`,
      ),
    )
    .where(eq(localities.isActive, true))
    .groupBy(localities.id)
    .having(sql`count(distinct ${products.id}) > 0`)
    .orderBy(asc(localities.sortOrder), asc(localities.name));

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    type: r.type,
    isDemo: r.isDemo,
    productCount: r.productCount,
  }));
}

export async function listActiveSellers(opts?: {
  localitySlug?: string;
  verifiedOnly?: boolean;
}): Promise<PublicSellerCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("sellers", "products", "localities");

  const conditions = [eq(sellers.status, "active")];
  if (opts?.localitySlug) {
    conditions.push(eq(localities.slug, opts.localitySlug));
  }
  if (opts?.verifiedOnly) {
    conditions.push(eq(sellers.verification, "verified"));
  }

  return db
    .select({
      id: sellers.id,
      slug: sellers.slug,
      businessName: sellers.businessName,
      description: sellers.description,
      story: sellers.story,
      profileImageUrl: sellers.profileImageUrl,
      logoUrl: sellers.logoUrl,
      verification: sellers.verification,
      isFeatured: sellers.isFeatured,
      isDemo: sellers.isDemo,
      localityName: localities.name,
      localitySlug: localities.slug,
      productCount: sql<number>`count(${products.id})::int`,
    })
    .from(sellers)
    .leftJoin(localities, eq(sellers.localityId, localities.id))
    .leftJoin(
      products,
      and(
        eq(products.sellerId, sellers.id),
        eq(products.status, "active"),
        isNull(products.archivedAt),
      ),
    )
    .where(and(...conditions))
    .groupBy(sellers.id, localities.name, localities.slug)
    .orderBy(
      sql`case when ${sellers.verification} = 'verified' then 0 else 1 end`,
      desc(sellers.isFeatured),
      asc(sellers.businessName),
    );
}

export const SELLER_DETAIL_PRODUCT_LIMIT = 48;

export interface SellerDetail extends PublicSellerCard {
  verifiedAt: Date | null;
  products: ProductCardItem[];
}

export type SellerLookupResult =
  | { status: "found"; seller: SellerDetail }
  | { status: "redirect"; slug: string }
  | { status: "not_found" };

export async function getSellerDetailBySlug(
  slug: string,
): Promise<SellerLookupResult> {
  "use cache";
  cacheLife("hours");
  cacheTag("sellers", `seller:${slug}`, "products");

  const [row] = await db
    .select({
      id: sellers.id,
      slug: sellers.slug,
      businessName: sellers.businessName,
      description: sellers.description,
      story: sellers.story,
      profileImageUrl: sellers.profileImageUrl,
      logoUrl: sellers.logoUrl,
      verification: sellers.verification,
      verifiedAt: sellers.verifiedAt,
      isFeatured: sellers.isFeatured,
      isDemo: sellers.isDemo,
      localityName: localities.name,
      localitySlug: localities.slug,
    })
    .from(sellers)
    .leftJoin(localities, eq(sellers.localityId, localities.id))
    .where(and(eq(sellers.slug, slug), eq(sellers.status, "active")))
    .limit(1);

  if (!row) {
    const [redir] = await db
      .select({ entityId: slugRedirects.entityId })
      .from(slugRedirects)
      .where(
        and(
          eq(slugRedirects.entityType, "seller"),
          eq(slugRedirects.oldSlug, slug),
        ),
      )
      .limit(1);

    if (redir) {
      const [target] = await db
        .select({ slug: sellers.slug })
        .from(sellers)
        .where(and(eq(sellers.id, redir.entityId), eq(sellers.status, "active")))
        .limit(1);
      if (target) return { status: "redirect", slug: target.slug };
    }

    return { status: "not_found" };
  }

  const activeProductConditions = and(
    eq(products.sellerId, row.id),
    eq(products.status, "active"),
    isNull(products.archivedAt),
  );

  const [hydratedProducts, [countRow]] = await Promise.all([
    db
      .select({ id: products.id })
      .from(products)
      .where(activeProductConditions)
      .orderBy(desc(products.isFeatured), desc(products.soldCount), desc(products.createdAt))
      .limit(SELLER_DETAIL_PRODUCT_LIMIT)
      .then((prodRows) => hydrateProductCards(prodRows.map((p) => p.id))),
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(products)
      .where(activeProductConditions),
  ]);

  return {
    status: "found",
    seller: {
      ...row,
      productCount: countRow?.cnt ?? hydratedProducts.length,
      products: hydratedProducts,
    },
  };
}

export async function createSellerSubmission(
  input: SellerSubmissionInput,
  ip: string | null | undefined,
): Promise<{ id: string | null; status: "pending" | "ignored" }> {
  if (input.website && input.website.trim().length > 0) {
    return { id: null, status: "ignored" };
  }

  let verifiedLocalityId: string | null = null;
  if (input.localityId && input.localityId.trim().length > 0) {
    const [loc] = await db
      .select({ id: localities.id })
      .from(localities)
      .where(and(eq(localities.id, input.localityId), eq(localities.isActive, true)))
      .limit(1);
    verifiedLocalityId = loc?.id ?? null;
  }

  const [created] = await db
    .insert(sellerSubmissions)
    .values({
      businessName: input.businessName,
      contactPerson: input.contactPerson,
      phone: input.phone,
      email: input.email ? input.email.toLowerCase() : null,
      sellerCategory: input.sellerCategory ?? "SHG",
      registrationNumber: input.registrationNumber
        ? input.registrationNumber
        : null,
      certificationType: input.certificationType ?? "NONE",
      certificationNumber: input.certificationNumber
        ? input.certificationNumber
        : null,
      localityText: input.localityText,
      localityId: verifiedLocalityId,
      pincode: input.pincode ? input.pincode : null,
      productSummary: input.productSummary,
      categoryHint: input.categoryHint ? input.categoryHint : null,
      message: input.message ? input.message : null,
      status: "pending",
      submitterIpHash: hashIp(ip),
    })
    .returning({ id: sellerSubmissions.id });

  log.info("seller_submission.created", {
    submissionId: created?.id ?? null,
    localityId: verifiedLocalityId,
  });

  return { id: created?.id ?? null, status: "pending" };
}

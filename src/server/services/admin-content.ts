import "server-only";
import { and, asc, desc, eq, inArray, isNull, ne } from "drizzle-orm";
import type { StaffContext } from "@/server/auth/guards";
import { db, type DbOrTx } from "@/server/db/client";
import { categories, products, sellers } from "@/server/db/schema/catalog";
import {
  banners,
  collections,
  contentPages,
  storeSettings,
  testimonials,
} from "@/server/db/schema/content";
import { AppError } from "@/server/errors";
import { assertCan } from "@/server/rbac/can";
import { audit } from "@/server/services/audit";
import { slugify } from "@/lib/slug";
import {
  type AnnouncementSettingsValue,
  type BannerSettingsValue,
  type HomepageSettingsValue,
  announcementSettingsValueSchema,
  bannerSettingsValueSchema,
  homepageSettingsValueSchema,
} from "@/server/validators/settings";
import type {
  UpdateContentPageInput,
  UpsertBannerInput,
  UpsertCollectionInput,
  UpsertTestimonialInput,
} from "@/server/validators/admin-content";

const REPLACE_MARKER = "[[REPLACE BEFORE LAUNCH]]";

export interface ReplaceLaunchWarning {
  source: "page" | "setting";
  keyOrSlug: string;
  title: string;
}

function normalizeOptionalText(val: string | null | undefined): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseOptionalDate(val: string | null | undefined): Date | null {
  if (!val || val.trim() === "") return null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) {
    throw AppError.validation("Invalid schedule date/time.");
  }
  return d;
}

async function readSettingDirect(dbOrTx: DbOrTx, key: string) {
  const [row] = await dbOrTx
    .select()
    .from(storeSettings)
    .where(eq(storeSettings.key, key))
    .limit(1);
  return row ?? null;
}

export async function getAdminContentOverview() {
  const [
    settingRows,
    pageRows,
    collectionRows,
    testimonialRows,
    productOptions,
    categoryOptions,
    sellerOptions,
  ] = await Promise.all([
    db.select().from(storeSettings),
    db.select().from(contentPages).orderBy(asc(contentPages.slug)),
    db
      .select()
      .from(collections)
      .orderBy(asc(collections.sortOrder), asc(collections.title)),
    db
      .select()
      .from(testimonials)
      .orderBy(asc(testimonials.sortOrder), desc(testimonials.createdAt)),
    db
      .select({
        id: products.id,
        name: products.name,
        slug: products.slug,
        status: products.status,
      })
      .from(products)
      .where(isNull(products.archivedAt))
      .orderBy(asc(products.name)),
    db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        isActive: categories.isActive,
      })
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.name)),
    db
      .select({
        id: sellers.id,
        businessName: sellers.businessName,
        slug: sellers.slug,
        status: sellers.status,
      })
      .from(sellers)
      .orderBy(asc(sellers.businessName)),
  ]);

  const settingsByKey = new Map(settingRows.map((s) => [s.key, s.value]));

  const homepageParsed = homepageSettingsValueSchema.safeParse(
    settingsByKey.get("homepage") ?? {},
  );
  const homepage = homepageParsed.success
    ? homepageParsed.data
    : homepageSettingsValueSchema.parse({ hero: {} });

  const announcementParsed = announcementSettingsValueSchema.safeParse(
    settingsByKey.get("announcement") ?? {},
  );
  const announcement = announcementParsed.success
    ? announcementParsed.data
    : announcementSettingsValueSchema.parse({});

  const replaceWarnings: ReplaceLaunchWarning[] = [];
  for (const p of pageRows) {
    if (
      p.body.includes(REPLACE_MARKER) ||
      p.title.includes(REPLACE_MARKER) ||
      (p.seoTitle ?? "").includes(REPLACE_MARKER) ||
      (p.seoDescription ?? "").includes(REPLACE_MARKER)
    ) {
      replaceWarnings.push({
        source: "page",
        keyOrSlug: p.slug,
        title: p.title,
      });
    }
  }
  for (const s of settingRows) {
    if (JSON.stringify(s.value).includes(REPLACE_MARKER)) {
      replaceWarnings.push({
        source: "setting",
        keyOrSlug: s.key,
        title: `Store Setting: ${s.key}`,
      });
    }
  }

  return {
    homepage,
    announcement,
    pages: pageRows,
    collections: collectionRows,
    testimonials: testimonialRows,
    replaceWarnings,
    pickers: {
      products: productOptions,
      categories: categoryOptions,
      sellers: sellerOptions,
    },
  };
}

export async function updateHomepageSettings(
  ctx: StaffContext,
  input: HomepageSettingsValue,
) {
  assertCan(ctx, "content.write");
  const validated = homepageSettingsValueSchema.parse(input);

  return db.transaction(async (tx) => {
    const prev = await readSettingDirect(tx, "homepage");
    await tx
      .insert(storeSettings)
      .values({
        key: "homepage",
        value: validated,
        updatedBy: ctx.user.id,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: storeSettings.key,
        set: {
          value: validated,
          updatedBy: ctx.user.id,
          updatedAt: new Date(),
        },
      });

    await audit(tx, ctx, {
      action: "settings.homepage_update",
      entityType: "store_settings",
      entityId: "homepage",
      before: prev?.value ?? null,
      after: validated,
    });

    return validated;
  });
}

export async function updateAnnouncementSettings(
  ctx: StaffContext,
  input: AnnouncementSettingsValue,
) {
  assertCan(ctx, "content.write");
  const validated = announcementSettingsValueSchema.parse(input);

  return db.transaction(async (tx) => {
    const prev = await readSettingDirect(tx, "announcement");
    await tx
      .insert(storeSettings)
      .values({
        key: "announcement",
        value: validated,
        updatedBy: ctx.user.id,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: storeSettings.key,
        set: {
          value: validated,
          updatedBy: ctx.user.id,
          updatedAt: new Date(),
        },
      });

    await audit(tx, ctx, {
      action: "settings.announcement_update",
      entityType: "store_settings",
      entityId: "announcement",
      before: prev?.value ?? null,
      after: validated,
    });

    return validated;
  });
}

export async function updateContentPage(
  ctx: StaffContext,
  input: UpdateContentPageInput,
) {
  assertCan(ctx, "content.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(contentPages)
      .where(eq(contentPages.slug, input.slug))
      .limit(1);

    const payload = {
      slug: input.slug,
      title: input.title.trim(),
      body: input.body,
      seoTitle: normalizeOptionalText(input.seoTitle),
      seoDescription: normalizeOptionalText(input.seoDescription),
      updatedBy: ctx.user.id,
      updatedAt: new Date(),
    };

    const [saved] = await tx
      .insert(contentPages)
      .values(payload)
      .onConflictDoUpdate({
        target: contentPages.slug,
        set: {
          title: payload.title,
          body: payload.body,
          seoTitle: payload.seoTitle,
          seoDescription: payload.seoDescription,
          updatedBy: ctx.user.id,
          updatedAt: payload.updatedAt,
        },
      })
      .returning();

    if (!saved) {
      throw AppError.internal("Failed to save content page.");
    }

    await audit(tx, ctx, {
      action: "content_page.update",
      entityType: "content_page",
      entityId: saved.slug,
      before: existing
        ? {
            title: existing.title,
            seoTitle: existing.seoTitle,
            bodyLength: existing.body.length,
          }
        : null,
      after: {
        title: saved.title,
        seoTitle: saved.seoTitle,
        bodyLength: saved.body.length,
      },
    });

    return saved;
  });
}

export async function upsertCollection(
  ctx: StaffContext,
  input: UpsertCollectionInput,
) {
  assertCan(ctx, "content.write");

  return db.transaction(async (tx) => {
    const uniqueProductIds = Array.from(new Set(input.productIds));
    if (uniqueProductIds.length > 0) {
      const existingProducts = await tx
        .select({ id: products.id })
        .from(products)
        .where(inArray(products.id, uniqueProductIds));
      if (existingProducts.length !== uniqueProductIds.length) {
        throw AppError.validation("One or more selected products do not exist.", {
          productIds: ["Refresh the page and select valid products."],
        });
      }
    }

    const startsAt = parseOptionalDate(input.startsAt);
    const endsAt = parseOptionalDate(input.endsAt);

    if (input.id) {
      const [existing] = await tx
        .select()
        .from(collections)
        .where(eq(collections.id, input.id))
        .limit(1);
      if (!existing) {
        throw AppError.notFound("Collection not found.");
      }

      const finalSlug = slugify(input.slug || input.title) || existing.slug;
      const [conflict] = await tx
        .select({ id: collections.id })
        .from(collections)
        .where(
          and(eq(collections.slug, finalSlug), ne(collections.id, existing.id)),
        )
        .limit(1);
      if (conflict) {
        throw AppError.conflict("Another collection already uses this slug.");
      }

      const [updated] = await tx
        .update(collections)
        .set({
          slug: finalSlug,
          title: input.title.trim(),
          description: normalizeOptionalText(input.description),
          imageUrl: normalizeOptionalText(input.imageUrl),
          productIds: uniqueProductIds,
          startsAt,
          endsAt,
          isActive: input.isActive,
          sortOrder: input.sortOrder,
          updatedAt: new Date(),
        })
        .where(eq(collections.id, existing.id))
        .returning();

      if (!updated) {
        throw AppError.internal("Failed to update collection.");
      }

      await audit(tx, ctx, {
        action: "collection.update",
        entityType: "collection",
        entityId: updated.id,
        before: existing,
        after: updated,
      });

      return updated;
    }

    const baseSlug = slugify(input.slug || input.title) || "collection";
    let finalSlug = baseSlug;
    if (input.slug && input.slug.trim()) {
      const [conflict] = await tx
        .select({ id: collections.id })
        .from(collections)
        .where(eq(collections.slug, finalSlug))
        .limit(1);
      if (conflict) {
        throw AppError.conflict("A collection with this slug already exists.");
      }
    } else {
      for (let i = 2; i <= 50; i += 1) {
        const [conflict] = await tx
          .select({ id: collections.id })
          .from(collections)
          .where(eq(collections.slug, finalSlug))
          .limit(1);
        if (!conflict) break;
        finalSlug = `${baseSlug}-${i}`;
      }
    }

    const [created] = await tx
      .insert(collections)
      .values({
        slug: finalSlug,
        title: input.title.trim(),
        description: normalizeOptionalText(input.description),
        imageUrl: normalizeOptionalText(input.imageUrl),
        productIds: uniqueProductIds,
        startsAt,
        endsAt,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      })
      .returning();

    if (!created) {
      throw AppError.internal("Failed to create collection.");
    }

    await audit(tx, ctx, {
      action: "collection.create",
      entityType: "collection",
      entityId: created.id,
      after: created,
    });

    return created;
  });
}

export async function deleteCollection(ctx: StaffContext, id: string) {
  assertCan(ctx, "content.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(collections)
      .where(eq(collections.id, id))
      .limit(1);
    if (!existing) {
      throw AppError.notFound("Collection not found.");
    }

    await tx.delete(collections).where(eq(collections.id, id));

    await audit(tx, ctx, {
      action: "collection.delete",
      entityType: "collection",
      entityId: existing.id,
      before: existing,
    });

    return { id: existing.id };
  });
}

export async function upsertTestimonial(
  ctx: StaffContext,
  input: UpsertTestimonialInput,
) {
  assertCan(ctx, "content.write");

  return db.transaction(async (tx) => {
    if (input.id) {
      const [existing] = await tx
        .select()
        .from(testimonials)
        .where(eq(testimonials.id, input.id))
        .limit(1);
      if (!existing) {
        throw AppError.notFound("Testimonial not found.");
      }

      const [updated] = await tx
        .update(testimonials)
        .set({
          authorName: input.authorName.trim(),
          authorLocality: normalizeOptionalText(input.authorLocality),
          body: input.body.trim(),
          isDemo: input.isDemo,
          isActive: input.isActive,
          sortOrder: input.sortOrder,
          updatedAt: new Date(),
        })
        .where(eq(testimonials.id, existing.id))
        .returning();

      if (!updated) {
        throw AppError.internal("Failed to update testimonial.");
      }

      await audit(tx, ctx, {
        action: "testimonial.update",
        entityType: "testimonial",
        entityId: updated.id,
        before: existing,
        after: updated,
      });

      return updated;
    }

    const [created] = await tx
      .insert(testimonials)
      .values({
        authorName: input.authorName.trim(),
        authorLocality: normalizeOptionalText(input.authorLocality),
        body: input.body.trim(),
        isDemo: input.isDemo,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      })
      .returning();

    if (!created) {
      throw AppError.internal("Failed to create testimonial.");
    }

    await audit(tx, ctx, {
      action: "testimonial.create",
      entityType: "testimonial",
      entityId: created.id,
      after: created,
    });

    return created;
  });
}

export async function deleteTestimonial(ctx: StaffContext, id: string) {
  assertCan(ctx, "content.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(testimonials)
      .where(eq(testimonials.id, id))
      .limit(1);
    if (!existing) {
      throw AppError.notFound("Testimonial not found.");
    }

    await tx.delete(testimonials).where(eq(testimonials.id, id));

    await audit(tx, ctx, {
      action: "testimonial.delete",
      entityType: "testimonial",
      entityId: existing.id,
      before: existing,
    });

    return { id: existing.id };
  });
}

export async function listAdminBanners() {
  return db
    .select()
    .from(banners)
    .orderBy(asc(banners.placement), asc(banners.sortOrder), desc(banners.createdAt));
}

export async function upsertBanner(
  ctx: StaffContext,
  input: UpsertBannerInput,
) {
  assertCan(ctx, "content.write");

  return db.transaction(async (tx) => {
    const startsAt = parseOptionalDate(input.startsAt);
    const endsAt = parseOptionalDate(input.endsAt);

    if (input.id) {
      const [existing] = await tx
        .select()
        .from(banners)
        .where(eq(banners.id, input.id))
        .limit(1);
      if (!existing) {
        throw AppError.notFound("Banner not found.");
      }

      const [updated] = await tx
        .update(banners)
        .set({
          placement: input.placement,
          title: input.title.trim(),
          subtitle: normalizeOptionalText(input.subtitle),
          imageUrl: input.imageUrl.trim(),
          mobileImageUrl: normalizeOptionalText(input.mobileImageUrl),
          ctaLabel: normalizeOptionalText(input.ctaLabel),
          ctaHref: normalizeOptionalText(input.ctaHref),
          startsAt,
          endsAt,
          isActive: input.isActive,
          sortOrder: input.sortOrder,
          updatedAt: new Date(),
        })
        .where(eq(banners.id, existing.id))
        .returning();

      if (!updated) {
        throw AppError.internal("Failed to update banner.");
      }

      await audit(tx, ctx, {
        action: "banner.update",
        entityType: "banner",
        entityId: updated.id,
        before: existing,
        after: updated,
      });

      return updated;
    }

    const [created] = await tx
      .insert(banners)
      .values({
        placement: input.placement,
        title: input.title.trim(),
        subtitle: normalizeOptionalText(input.subtitle),
        imageUrl: input.imageUrl.trim(),
        mobileImageUrl: normalizeOptionalText(input.mobileImageUrl),
        ctaLabel: normalizeOptionalText(input.ctaLabel),
        ctaHref: normalizeOptionalText(input.ctaHref),
        startsAt,
        endsAt,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      })
      .returning();

    if (!created) {
      throw AppError.internal("Failed to create banner.");
    }

    await audit(tx, ctx, {
      action: "banner.create",
      entityType: "banner",
      entityId: created.id,
      after: created,
    });

    return created;
  });
}

export async function deleteBanner(ctx: StaffContext, id: string) {
  assertCan(ctx, "content.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(banners)
      .where(eq(banners.id, id))
      .limit(1);
    if (!existing) {
      throw AppError.notFound("Banner not found.");
    }

    await tx.delete(banners).where(eq(banners.id, id));

    await audit(tx, ctx, {
      action: "banner.delete",
      entityType: "banner",
      entityId: existing.id,
      before: existing,
    });

    return { id: existing.id };
  });
}

export async function toggleBannerActive(
  ctx: StaffContext,
  id: string,
  isActive: boolean,
) {
  assertCan(ctx, "content.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(banners)
      .where(eq(banners.id, id))
      .limit(1);
    if (!existing) {
      throw AppError.notFound("Banner not found.");
    }

    const [updated] = await tx
      .update(banners)
      .set({ isActive, updatedAt: new Date() })
      .where(eq(banners.id, id))
      .returning();

    if (!updated) {
      throw AppError.internal("Failed to update banner status.");
    }

    await audit(tx, ctx, {
      action: "banner.toggle",
      entityType: "banner",
      entityId: updated.id,
      before: { isActive: existing.isActive },
      after: { isActive: updated.isActive },
    });

    return updated;
  });
}

export async function reorderBanner(
  ctx: StaffContext,
  id: string,
  direction: "up" | "down",
) {
  assertCan(ctx, "content.write");

  return db.transaction(async (tx) => {
    const [target] = await tx
      .select()
      .from(banners)
      .where(eq(banners.id, id))
      .limit(1);
    if (!target) {
      throw AppError.notFound("Banner not found.");
    }

    const siblings = await tx
      .select()
      .from(banners)
      .where(eq(banners.placement, target.placement))
      .orderBy(asc(banners.sortOrder), desc(banners.createdAt));

    const idx = siblings.findIndex((b) => b.id === id);
    if (idx === -1) return { id };
    const neighborIdx = direction === "up" ? idx - 1 : idx + 1;
    if (neighborIdx < 0 || neighborIdx >= siblings.length) {
      return { id };
    }

    const reordered = [...siblings];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(neighborIdx, 0, moved!);

    const now = new Date();
    for (let i = 0; i < reordered.length; i += 1) {
      const row = reordered[i]!;
      if (row.sortOrder !== i) {
        await tx
          .update(banners)
          .set({ sortOrder: i, updatedAt: now })
          .where(eq(banners.id, row.id));
      }
    }

    await audit(tx, ctx, {
      action: "banner.reorder",
      entityType: "banner",
      entityId: target.id,
      after: { placement: target.placement, direction, newIndex: neighborIdx },
    });

    return { id: target.id };
  });
}

export async function updateBannerSettings(
  ctx: StaffContext,
  input: BannerSettingsValue,
) {
  assertCan(ctx, "content.write");
  const validated = bannerSettingsValueSchema.parse(input);

  return db.transaction(async (tx) => {
    const prev = await readSettingDirect(tx, "banners");
    await tx
      .insert(storeSettings)
      .values({
        key: "banners",
        value: validated,
        updatedBy: ctx.user.id,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: storeSettings.key,
        set: {
          value: validated,
          updatedBy: ctx.user.id,
          updatedAt: new Date(),
        },
      });

    await audit(tx, ctx, {
      action: "settings.banners_update",
      entityType: "store_settings",
      entityId: "banners",
      before: prev?.value ?? null,
      after: validated,
    });

    return validated;
  });
}

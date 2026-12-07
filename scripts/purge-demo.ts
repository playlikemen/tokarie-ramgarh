import "../src/server/db/seed/load-env";
import { eq, ilike, inArray, sql } from "drizzle-orm";
import { db, pgClient } from "@/server/db/client";
import {
  collections,
  contentPages,
  products,
  sellers,
  testimonials,
} from "@/server/db/schema";
import { deliveryZones, localities } from "@/server/db/schema/geo";
import { orderItems } from "@/server/db/schema/orders";

function hasFlag(flag: string): boolean {
  return process.argv.slice(2).includes(flag);
}

async function runPurgeDemo() {
  const apply = hasFlag("--apply");

  const demoProducts = await db
    .select({
      id: products.id,
      slug: products.slug,
      status: products.status,
    })
    .from(products)
    .where(eq(products.isDemo, true));

  const demoProductIds = demoProducts.map((p) => p.id);
  let referencedProductIdSet = new Set<string>();

  if (demoProductIds.length > 0) {
    const orderedRows = await db
      .selectDistinct({ productId: orderItems.productId })
      .from(orderItems)
      .where(inArray(orderItems.productId, demoProductIds));
    referencedProductIdSet = new Set(orderedRows.map((r) => r.productId));
  }

  const productsToArchive = demoProducts.filter(
    (p) => referencedProductIdSet.has(p.id) && p.status !== "archived",
  );
  const productsToDelete = demoProducts.filter(
    (p) => !referencedProductIdSet.has(p.id),
  );

  const demoSellers = await db
    .select({
      id: sellers.id,
      slug: sellers.slug,
      status: sellers.status,
    })
    .from(sellers)
    .where(eq(sellers.isDemo, true));

  const demoLocalities = await db
    .select({ id: localities.id, slug: localities.slug })
    .from(localities)
    .where(eq(localities.isDemo, true));

  const demoTestimonials = await db
    .select({ id: testimonials.id })
    .from(testimonials)
    .where(eq(testimonials.isDemo, true));

  const placeholderPages = await db
    .select({ slug: contentPages.slug, title: contentPages.title })
    .from(contentPages)
    .where(ilike(contentPages.body, "%[[REPLACE BEFORE LAUNCH]]%"));

  const [zoneCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(deliveryZones);

  if (!apply) {
    console.info("Dry run (no changes written). Pass --apply to execute.");
    console.info(
      JSON.stringify(
        {
          mode: "dry-run",
          demoProductsTotal: demoProducts.length,
          productsToDelete: productsToDelete.map((p) => p.slug),
          productsToArchiveDueToOrders: productsToArchive.map((p) => p.slug),
          demoSellersFound: demoSellers.map((s) => s.slug),
          demoLocalitiesToRemove: demoLocalities.map((l) => l.slug),
          demoTestimonialsToRemove: demoTestimonials.length,
          contentPagesNeedingReplacement: placeholderPages.map((p) => p.slug),
          configuredDeliveryZones: zoneCountRow?.count ?? 0,
        },
        null,
        2,
      ),
    );
    return;
  }

  const summary = await db.transaction(async (tx) => {
    const deleteProdIds = productsToDelete.map((p) => p.id);
    const archiveProdIds = productsToArchive.map((p) => p.id);
    const now = new Date();

    let collectionsUpdated = 0;
    if (deleteProdIds.length > 0) {
      const deleteSet = new Set(deleteProdIds);
      const allCollections = await tx
        .select({ id: collections.id, productIds: collections.productIds })
        .from(collections);
      for (const col of allCollections) {
        const filtered = col.productIds.filter((pid) => !deleteSet.has(pid));
        if (filtered.length !== col.productIds.length) {
          await tx
            .update(collections)
            .set({ productIds: filtered, updatedAt: now })
            .where(eq(collections.id, col.id));
          collectionsUpdated += 1;
        }
      }
      await tx.delete(products).where(inArray(products.id, deleteProdIds));
    }

    if (archiveProdIds.length > 0) {
      await tx
        .update(products)
        .set({ status: "archived", archivedAt: now, updatedAt: now })
        .where(inArray(products.id, archiveProdIds));
    }

    // Sellers: delete demo sellers that have zero remaining products & zero order items;
    // deactivate demo sellers kept for historical product/order foreign keys.
    let deletedSellers = 0;
    let deactivatedSellers = 0;
    if (demoSellers.length > 0) {
      const demoSellerIds = demoSellers.map((s) => s.id);
      const prodSellers = await tx
        .selectDistinct({ sellerId: products.sellerId })
        .from(products)
        .where(inArray(products.sellerId, demoSellerIds));
      const orderSellers = await tx
        .selectDistinct({ sellerId: orderItems.sellerId })
        .from(orderItems)
        .where(inArray(orderItems.sellerId, demoSellerIds));

      const keepSellerIds = new Set([
        ...prodSellers.map((r) => r.sellerId),
        ...orderSellers.map((r) => r.sellerId),
      ]);

      const sellersToDelete = demoSellerIds.filter((id) => !keepSellerIds.has(id));
      const sellersToDeactivate = demoSellerIds.filter((id) =>
        keepSellerIds.has(id),
      );

      if (sellersToDelete.length > 0) {
        const del = await tx
          .delete(sellers)
          .where(inArray(sellers.id, sellersToDelete))
          .returning({ id: sellers.id });
        deletedSellers = del.length;
      }

      if (sellersToDeactivate.length > 0) {
        const deact = await tx
          .update(sellers)
          .set({ status: "inactive", isFeatured: false, updatedAt: now })
          .where(inArray(sellers.id, sellersToDeactivate))
          .returning({ id: sellers.id });
        deactivatedSellers = deact.length;
      }
    }

    let deletedLocalities = 0;
    if (demoLocalities.length > 0) {
      const locIds = demoLocalities.map((l) => l.id);
      const del = await tx
        .delete(localities)
        .where(inArray(localities.id, locIds))
        .returning({ id: localities.id });
      deletedLocalities = del.length;
    }

    let deletedTestimonials = 0;
    if (demoTestimonials.length > 0) {
      const del = await tx
        .delete(testimonials)
        .where(eq(testimonials.isDemo, true))
        .returning({ id: testimonials.id });
      deletedTestimonials = del.length;
    }

    return {
      mode: "applied",
      deletedProducts: deleteProdIds.length,
      archivedProductsWithOrders: archiveProdIds.length,
      collectionsUpdated,
      deletedSellers,
      deactivatedSellersWithOrders: deactivatedSellers,
      deletedLocalities,
      deletedTestimonials,
      contentPagesNeedingReplacement: placeholderPages.map((p) => p.slug),
      configuredDeliveryZones: zoneCountRow?.count ?? 0,
    };
  });

  console.info("Demo cleanup complete:");
  console.info(JSON.stringify(summary, null, 2));
}

runPurgeDemo()
  .catch((err) => {
    console.error("Failed to run purge-demo:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pgClient.end({ timeout: 5 });
  });

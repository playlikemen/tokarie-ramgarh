import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { parseCatalogFilters } from "@/lib/catalog-filters";
import { db } from "@/server/db/client";
import {
  categories,
  productVariants,
  products,
  sellers,
} from "@/server/db/schema/catalog";
import { inventory } from "@/server/db/schema/inventory";
import { runSeed } from "@/server/db/seed";
import { listProducts } from "@/server/services/catalog";
import { getSearchSuggestions, searchCatalog } from "@/server/services/search";
import {
  closeTestDb,
  ensureTestDbMigrated,
  truncateAllTables,
} from "../setup/db";

describe("Catalog filters & search integration", () => {
  beforeAll(async () => {
    await ensureTestDbMigrated();
  });

  beforeEach(async () => {
    await truncateAllTables();
    await runSeed({ silent: true });
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it("ranks name match ahead of description match, supports typo fallback, combines filters with AND, and hides draft/archived", async () => {
    // Add a product whose name is generic but description contains "bamboo", plus a draft and archived product
    const [cat] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, "handicrafts-and-handmade-products"))
      .limit(1);
    const [seller] = await db
      .select({ id: sellers.id })
      .from(sellers)
      .where(eq(sellers.slug, "demo-tokri-craft-studio"))
      .limit(1);

    const [descOnly] = await db
      .insert(products)
      .values({
        slug: "test-wooden-crate",
        name: "Cedar Utility Crate (Demo)",
        shortDescription: "Hand-finished storage box",
        description: "Pairs cleanly alongside bamboo craft collections.",
        categoryId: cat!.id,
        sellerId: seller!.id,
        status: "active",
        minPricePaise: 25000,
        maxMrpPaise: 30000,
        isDemo: true,
      })
      .returning({ id: products.id });

    const [draftProd] = await db
      .insert(products)
      .values({
        slug: "test-draft-bamboo",
        name: "Draft Bamboo Item",
        description: "Draft bamboo item",
        categoryId: cat!.id,
        sellerId: seller!.id,
        status: "draft",
        minPricePaise: 10000,
        maxMrpPaise: 10000,
        isDemo: true,
      })
      .returning({ id: products.id });

    const [archivedProd] = await db
      .insert(products)
      .values({
        slug: "test-archived-bamboo",
        name: "Archived Bamboo Item",
        description: "Archived bamboo item",
        categoryId: cat!.id,
        sellerId: seller!.id,
        status: "archived",
        archivedAt: new Date(),
        minPricePaise: 10000,
        maxMrpPaise: 10000,
        isDemo: true,
      })
      .returning({ id: products.id });

    for (const [idx, pid] of [
      descOnly!.id,
      draftProd!.id,
      archivedProd!.id,
    ].entries()) {
      const [variant] = await db
        .insert(productVariants)
        .values({
          productId: pid,
          sku: `TST-BMB-${idx}`,
          name: "Default",
          mrpPaise: 30000,
          pricePaise: 25000,
          isDefault: true,
          isActive: true,
        })
        .returning({ id: productVariants.id });
      await db.insert(inventory).values({
        variantId: variant!.id,
        onHand: 10,
        reserved: 0,
      });
    }

    // 1. Name match ("Hand-Woven Bamboo Tokri Basket (Demo)") ranks ahead of description-only match
    const bambooRes = await searchCatalog(
      parseCatalogFilters({ q: "bamboo", sort: "relevance" }),
    );
    expect(bambooRes.total).toBeGreaterThanOrEqual(2);
    expect(bambooRes.items[0]?.name.toLowerCase()).toContain("bamboo");

    const returnedSlugs = bambooRes.items.map((p) => p.slug);
    expect(returnedSlugs).not.toContain("test-draft-bamboo");
    expect(returnedSlugs).not.toContain("test-archived-bamboo");

    // 2. Typo fallback (trigram) finds "Bamboo" when misspelled
    const typoRes = await searchCatalog(
      parseCatalogFilters({ q: "bambo tokri" }),
    );
    expect(typoRes.total).toBeGreaterThan(0);
    expect(typoRes.usedTrigramFallback).toBe(true);

    // 3. Filters combine with AND (category + inStock + price range)
    const filtered = await listProducts(
      parseCatalogFilters({
        category: "food-and-groceries",
        inStock: "1",
        min: "90",
        max: "200",
      }),
    );
    expect(filtered.items.length).toBeGreaterThan(0);
    for (const item of filtered.items) {
      expect(item.availableStock).toBeGreaterThan(0);
      expect(item.minPricePaise).toBeGreaterThanOrEqual(9000);
      expect(item.minPricePaise).toBeLessThanOrEqual(20000);
    }

    // 4. Suggestions never include draft/archived
    const suggest = await getSearchSuggestions("Bamboo");
    const suggestSlugs = suggest.products.map((p) => p.slug);
    expect(suggestSlugs).not.toContain("test-draft-bamboo");
    expect(suggestSlugs).not.toContain("test-archived-bamboo");
  });
});

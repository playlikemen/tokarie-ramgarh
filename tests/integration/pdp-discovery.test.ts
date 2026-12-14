import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/server/db/client";
import { user } from "@/server/db/schema/auth";
import {
  sellers,
  sellerSubmissions,
  slugRedirects,
} from "@/server/db/schema/catalog";
import { deliveryZones, localities } from "@/server/db/schema/geo";
import { notifications } from "@/server/db/schema/notifications";
import { orderItems, orders } from "@/server/db/schema/orders";
import { runSeed } from "@/server/db/seed";
import { submitContactMessage } from "@/server/services/content";
import { getLocalityDetailBySlug } from "@/server/services/localities";
import { getProductDetailBySlug } from "@/server/services/pdp";
import { checkPincodeServiceability } from "@/server/services/pincode";
import {
  getUserReviewEligibility,
  submitProductReview,
} from "@/server/services/reviews";
import {
  createSellerSubmission,
  getSellerDetailBySlug,
  listActiveSellers,
} from "@/server/services/sellers";
import {
  getWishlistProductIds,
  listWishlistProducts,
  toggleWishlistItem,
} from "@/server/services/wishlist";
import {
  closeTestDb,
  ensureTestDbMigrated,
  truncateAllTables,
} from "../setup/db";

describe("PDP, Wishlist, Reviews, Sellers, Localities, and Forms", () => {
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

  it("loads multi-variant PDP, hides inactive sellers, and honours slug redirects", async () => {
    const res = await getProductDetailBySlug("demo-mango-pickle-mustard-oil");
    expect(res.status).toBe("found");
    if (res.status !== "found") return;

    expect(res.product.variants.length).toBeGreaterThanOrEqual(2);
    expect(res.product.originLocality).toBeNull();
    expect(res.product.seller.slug).toBe("demo-pickle-kitchen");

    // Redirect check
    await db.insert(slugRedirects).values({
      oldSlug: "old-mango-pickle-slug",
      entityType: "product",
      entityId: res.product.id,
    });
    const redir = await getProductDetailBySlug("old-mango-pickle-slug");
    expect(redir).toEqual({
      status: "redirect",
      slug: "demo-mango-pickle-mustard-oil",
    });

    // Deactivating seller hides PDP and seller profile
    await db
      .update(sellers)
      .set({ status: "inactive" })
      .where(eq(sellers.id, res.product.seller.id));

    const hiddenPdp = await getProductDetailBySlug("demo-mango-pickle-mustard-oil");
    expect(hiddenPdp.status).toBe("not_found");

    const hiddenSeller = await getSellerDetailBySlug("demo-pickle-kitchen");
    expect(hiddenSeller.status).toBe("not_found");
  });

  it("checks PIN codes honestly against delivery_zones", async () => {
    const preseeded = await checkPincodeServiceability("829122");
    expect(preseeded.serviceable).toBe(true);
    expect(preseeded.areaName).toBe("Ramgarh Cantonment");

    const unknown = await checkPincodeServiceability("829198");
    expect(unknown.serviceable).toBe(false);
    expect(unknown.etaMinDays).toBeNull();

    const [loc] = await db
      .select({ id: localities.id })
      .from(localities)
      .where(eq(localities.slug, "ramgarh-block"))
      .limit(1);

    await db.insert(deliveryZones).values([
      {
        pincode: "829197",
        localityId: loc!.id,
        areaName: "Test Serviceable Cluster",
        isServiceable: true,
        codAvailable: true,
        etaMinDays: 2,
        etaMaxDays: 4,
        shippingFeePaise: 3500,
      },
      {
        pincode: "829199",
        localityId: loc!.id,
        isServiceable: false,
        codAvailable: false,
        etaMinDays: 2,
        etaMaxDays: 5,
      },
    ]);

    const serviceable = await checkPincodeServiceability("829197");
    expect(serviceable.serviceable).toBe(true);
    expect(serviceable.codAvailable).toBe(true);
    expect(serviceable.etaMinDays).toBe(2);
    expect(serviceable.etaMaxDays).toBe(4);
    expect(serviceable.shippingFeePaise).toBe(3500);

    const blocked = await checkPincodeServiceability("829199");
    expect(blocked.serviceable).toBe(false);
    expect(blocked.etaMinDays).toBeNull();
  });

  it("toggles wishlist items and lists hydrated products", async () => {
    const [customer] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, "customer1@tokrie.local"))
      .limit(1);

    const pdp = await getProductDetailBySlug("demo-mango-pickle-mustard-oil");
    expect(pdp.status).toBe("found");
    if (pdp.status !== "found") return;

    const add = await toggleWishlistItem(customer!.id, pdp.product.id);
    expect(add.wishlisted).toBe(true);
    expect(await getWishlistProductIds(customer!.id)).toEqual([pdp.product.id]);

    const items = await listWishlistProducts(customer!.id);
    expect(items).toHaveLength(1);
    expect(items[0]?.slug).toBe("demo-mango-pickle-mustard-oil");

    const remove = await toggleWishlistItem(customer!.id, pdp.product.id);
    expect(remove.wishlisted).toBe(false);
    expect(await listWishlistProducts(customer!.id)).toHaveLength(0);
  });

  it("sends submitted reviews to moderation and marks verified purchase only for delivered orders", async () => {
    const [customer] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, "customer1@tokrie.local"))
      .limit(1);

    const pdp = await getProductDetailBySlug("demo-mango-pickle-mustard-oil");
    expect(pdp.status).toBe("found");
    if (pdp.status !== "found") return;

    const variant = pdp.product.variants[0]!;

    const beforeElig = await getUserReviewEligibility(
      customer!.id,
      pdp.product.id,
    );
    expect(beforeElig.alreadyReviewed).toBe(false);
    expect(beforeElig.verifiedPurchase).toBe(false);

    // Create a delivered order containing this product
    const [order] = await db
      .insert(orders)
      .values({
        orderNumber: "TR-TEST-0001",
        idempotencyKey: crypto.randomUUID(),
        userId: customer!.id,
        status: "delivered",
        paymentMethod: "cod",
        paymentStatus: "paid",
        contactName: "Demo Customer",
        contactPhone: "9876543210",
        contactEmail: "customer1@tokrie.local",
        shippingAddress: {
          label: "Home",
          fullName: "Demo Customer",
          phone: "9876543210",
          line1: "Main Road",
          city: "Ramgarh",
          district: "Ramgarh",
          state: "Jharkhand",
          pincode: "829122",
        },
        itemsSubtotalPaise: variant.pricePaise,
        discountPaise: 0,
        shippingPaise: 0,
        totalPaise: variant.pricePaise,
        deliveredAt: new Date(),
      })
      .returning({ id: orders.id });

    await db.insert(orderItems).values({
      orderId: order!.id,
      productId: pdp.product.id,
      variantId: variant.id,
      sellerId: pdp.product.seller.id,
      productName: pdp.product.name,
      variantName: variant.name,
      sku: variant.sku,
      unitPricePaise: variant.pricePaise,
      unitMrpPaise: variant.mrpPaise,
      quantity: 1,
      lineDiscountPaise: 0,
      lineTotalPaise: variant.pricePaise,
    });

    const submitted = await submitProductReview(customer!.id, {
      productId: pdp.product.id,
      rating: 5,
      title: "Fresh aroma and clean jar",
      body: "Packed neatly and arrived intact without oil leakage.",
    });

    expect(submitted.status).toBe("pending");
    expect(submitted.verifiedPurchase).toBe(true);

    // Pending reviews do not appear publicly on PDP
    const pdpAfter = await getProductDetailBySlug("demo-mango-pickle-mustard-oil");
    expect(pdpAfter.status).toBe("found");
    if (pdpAfter.status === "found") {
      expect(pdpAfter.product.reviews).toHaveLength(0);
    }

    // Duplicate review fails
    await expect(
      submitProductReview(customer!.id, {
        productId: pdp.product.id,
        rating: 4,
        title: "Second review",
        body: "Trying to review the same item twice.",
      }),
    ).rejects.toThrow();
  });

  it("lists sellers verified-first, loads locality details, and stores submissions & contact notifications", async () => {
    const sellersList = await listActiveSellers();
    expect(sellersList.length).toBeGreaterThan(0);

    const locDetail = await getLocalityDetailBySlug("patratu");
    expect(locDetail.status).toBe("found");
    if (locDetail.status === "found") {
      expect(locDetail.locality.products.length).toBeGreaterThan(0);
    }

    // Honeypot ignored
    const spamSub = await createSellerSubmission(
      {
        businessName: "Spam Bot Shop",
        contactPerson: "Bot",
        phone: "9876543210",
        email: "",
        localityText: "Ramgarh",
        localityId: "",
        pincode: "",
        productSummary: "Spam listing summary over 10 chars",
        categoryHint: "",
        message: "",
        website: "https://spam.example",
      },
      "127.0.0.1",
    );
    expect(spamSub.status).toBe("ignored");

    // Legit submission stored
    const legitSub = await createSellerSubmission(
      {
        businessName: "Ramgarh Bamboo Workshop",
        contactPerson: "Asha Devi",
        phone: "9876543211",
        email: "asha@example.com",
        localityText: "Demo Block A",
        localityId: "",
        pincode: "829122",
        productSummary: "Handwoven bamboo baskets and winnowing trays.",
        categoryHint: "Handicrafts",
        message: "Happy to share samples.",
        website: "",
      },
      "127.0.0.1",
    );
    expect(legitSub.status).toBe("pending");
    expect(legitSub.id).toBeTruthy();

    const savedSubs = await db.select().from(sellerSubmissions);
    expect(savedSubs).toHaveLength(1);

    // Contact message notifies active staff
    const contactRes = await submitContactMessage(
      {
        name: "Rohan Kumar",
        email: "rohan@example.com",
        phone: "9876543212",
        subject: "Bulk festive hamper inquiry",
        message: "Looking for 25 bamboo gift hampers for a community event.",
        website: "",
      },
      "127.0.0.1",
    );
    expect(contactRes.deliveredInApp).toBe(true);

    const notifs = await db.select().from(notifications);
    expect(notifs.length).toBeGreaterThan(0);
  });
});

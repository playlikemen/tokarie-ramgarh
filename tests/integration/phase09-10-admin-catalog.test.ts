import { and, desc, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { parseCatalogFilters } from "@/lib/catalog-filters";
import { loadStaffContextForUser, type SessionUser } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { adminAuditLogs } from "@/server/db/schema/audit";
import { user } from "@/server/db/schema/auth";
import {
  categories,
  productVariants,
  products,
  sellers,
  slugRedirects,
} from "@/server/db/schema/catalog";
import { contentPages } from "@/server/db/schema/content";
import { inventory } from "@/server/db/schema/inventory";
import { orderItems, orders } from "@/server/db/schema/orders";
import { roles, staffMembers } from "@/server/db/schema/rbac";
import { runSeed } from "@/server/db/seed";
import { AppError } from "@/server/errors";
import { syncRbacDefaults } from "@/server/rbac/sync";
import {
  archiveProduct,
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  getAdminProductById,
  listAdminCategories,
  listAdminProducts,
  reorderCategory,
  restoreProduct,
  updateProduct,
} from "@/server/services/admin-catalog";
import {
  adjustInventory,
  getVariantInventoryMovements,
  listAdminInventory,
} from "@/server/services/admin-inventory";
import { globalAdminSearch } from "@/server/services/admin-search";
import { getDashboardAnalytics } from "@/server/services/analytics";
import { listProducts } from "@/server/services/catalog";
import { getProductDetailBySlug } from "@/server/services/pdp";
import { quote } from "@/server/services/pricing";
import { parseAdminProductFilters } from "@/server/validators/admin-catalog";
import { parseAdminInventoryFilters } from "@/server/validators/admin-inventory";
import {
  closeTestDb,
  ensureTestDbMigrated,
  truncateAllTables,
} from "../setup/db";

async function createStaffMember(opts: {
  name: string;
  email: string;
  roleKey: "super_admin" | "admin" | "operations_manager";
}) {
  const [insertedUser] = await db
    .insert(user)
    .values({
      name: opts.name,
      email: opts.email,
      emailVerified: true,
      phone: "9876500001",
      status: "active",
    })
    .returning();

  const [role] = await db
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.key, opts.roleKey))
    .limit(1);

  await db.insert(staffMembers).values({
    userId: insertedUser!.id,
    roleId: role!.id,
    isActive: true,
  });

  const sessionUser: SessionUser = {
    id: insertedUser!.id,
    name: insertedUser!.name,
    email: insertedUser!.email,
    emailVerified: insertedUser!.emailVerified,
    image: insertedUser!.image,
    phone: insertedUser!.phone,
    status: insertedUser!.status,
  };

  return loadStaffContextForUser(sessionUser);
}

describe("Phase 09 & 10: Admin Analytics, Search, Catalog, Categories & Inventory", () => {
  beforeAll(async () => {
    await ensureTestDbMigrated();
  });

  beforeEach(async () => {
    await truncateAllTables();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it("computes exact hand-computed dashboard analytics on paid vs unpaid/cancelled/prior orders", async () => {
    await syncRbacDefaults(db);

    // 1 staff (excluded from customer count) + 2 customers
    await createStaffMember({
      name: "Ops User",
      email: "ops-analytics@tokrie.local",
      roleKey: "operations_manager",
    });

    const [custA, custB] = await db
      .insert(user)
      .values([
        {
          name: "Customer A",
          email: "cust-a@example.com",
          phone: "9876543210",
          status: "active",
        },
        {
          name: "Customer B",
          email: "cust-b@example.com",
          phone: "9876543211",
          status: "active",
        },
      ])
      .returning();

    const [catSpices, catCrafts] = await db
      .insert(categories)
      .values([
        { name: "Spices", slug: "spices", sortOrder: 1, isActive: true },
        { name: "Crafts", slug: "crafts", sortOrder: 2, isActive: true },
      ])
      .returning();

    const [seller] = await db
      .insert(sellers)
      .values({
        slug: "test-seller",
        businessName: "Test Seller",
        contactPerson: "Seller Contact",
        phone: "9876540000",
        status: "active",
        verification: "verified",
      })
      .returning();

    const [prod1, prod2] = await db
      .insert(products)
      .values([
        {
          slug: "prod-haldi",
          name: "Turmeric Pack",
          categoryId: catSpices!.id,
          sellerId: seller!.id,
          status: "active",
          minPricePaise: 15000,
          maxMrpPaise: 18000,
        },
        {
          slug: "prod-tokri",
          name: "Bamboo Tokri",
          categoryId: catCrafts!.id,
          sellerId: seller!.id,
          status: "active",
          minPricePaise: 30000,
          maxMrpPaise: 35000,
        },
      ])
      .returning();

    const [var1, var2, var3] = await db
      .insert(productVariants)
      .values([
        {
          productId: prod1!.id,
          sku: "SKU-HALDI-1",
          name: "250 g",
          mrpPaise: 18000,
          pricePaise: 15000,
          isDefault: true,
          isActive: true,
        },
        {
          productId: prod2!.id,
          sku: "SKU-TOKRI-1",
          name: "Medium",
          mrpPaise: 35000,
          pricePaise: 30000,
          isDefault: true,
          isActive: true,
        },
        {
          productId: prod2!.id,
          sku: "SKU-TOKRI-2",
          name: "Large",
          mrpPaise: 45000,
          pricePaise: 40000,
          isDefault: false,
          isActive: true,
        },
      ])
      .returning();

    // Inventory states:
    // var1: available = 3 <= threshold 3 -> LOW STOCK
    // var2: available = 0 <= 0 -> OUT OF STOCK
    // var3: available = 15 > threshold 5 -> HEALTHY
    await db.insert(inventory).values([
      { variantId: var1!.id, onHand: 5, reserved: 2, lowStockThreshold: 3 },
      { variantId: var2!.id, onHand: 2, reserved: 2, lowStockThreshold: 4 },
      { variantId: var3!.id, onHand: 15, reserved: 0, lowStockThreshold: 5 },
    ]);

    await db.insert(contentPages).values({
      slug: "about",
      title: "About",
      body: "[[REPLACE BEFORE LAUNCH]] Placeholder body",
    });

    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const thirtyFiveDaysAgo = new Date(now.getTime() - 35 * 24 * 60 * 60 * 1000);

    const baseShipping = {
      label: "Home",
      fullName: "Customer A",
      phone: "9876543210",
      line1: "Road 1",
      city: "Ramgarh",
      district: "Ramgarh",
      state: "Jharkhand",
      pincode: "829122",
    };

    const [ord1, ord2, , , , ord6] = await db
      .insert(orders)
      .values([
        {
          orderNumber: "TR-AN-001",
          idempotencyKey: crypto.randomUUID(),
          userId: custA!.id,
          status: "delivered",
          paymentMethod: "cod",
          paymentStatus: "paid",
          contactName: "Customer A",
          contactPhone: "9876543210",
          contactEmail: "cust-a@example.com",
          shippingAddress: baseShipping,
          itemsSubtotalPaise: 45000,
          discountPaise: 0,
          shippingPaise: 0,
          totalPaise: 45000,
          placedAt: now,
          deliveredAt: now,
        },
        {
          orderNumber: "TR-AN-002",
          idempotencyKey: crypto.randomUUID(),
          userId: custB!.id,
          status: "confirmed",
          paymentMethod: "razorpay",
          paymentStatus: "paid",
          contactName: "Customer B",
          contactPhone: "9876543211",
          contactEmail: "cust-b@example.com",
          shippingAddress: baseShipping,
          itemsSubtotalPaise: 30000,
          discountPaise: 0,
          shippingPaise: 0,
          totalPaise: 30000,
          placedAt: now,
        },
        {
          orderNumber: "TR-AN-003",
          idempotencyKey: crypto.randomUUID(),
          userId: custA!.id,
          status: "placed",
          paymentMethod: "cod",
          paymentStatus: "unpaid",
          contactName: "Customer A",
          contactPhone: "9876543210",
          contactEmail: "cust-a@example.com",
          shippingAddress: baseShipping,
          itemsSubtotalPaise: 99000,
          discountPaise: 0,
          shippingPaise: 0,
          totalPaise: 99000,
          placedAt: now,
        },
        {
          orderNumber: "TR-AN-004",
          idempotencyKey: crypto.randomUUID(),
          userId: custA!.id,
          status: "cancelled",
          paymentMethod: "cod",
          paymentStatus: "unpaid",
          contactName: "Customer A",
          contactPhone: "9876543210",
          contactEmail: "cust-a@example.com",
          shippingAddress: baseShipping,
          itemsSubtotalPaise: 50000,
          discountPaise: 0,
          shippingPaise: 0,
          totalPaise: 50000,
          placedAt: now,
        },
        {
          orderNumber: "TR-AN-005",
          idempotencyKey: crypto.randomUUID(),
          userId: custB!.id,
          status: "cancelled",
          paymentMethod: "razorpay",
          paymentStatus: "paid",
          contactName: "Customer B",
          contactPhone: "9876543211",
          contactEmail: "cust-b@example.com",
          shippingAddress: baseShipping,
          itemsSubtotalPaise: 70000,
          discountPaise: 0,
          shippingPaise: 0,
          totalPaise: 70000,
          placedAt: yesterday,
        },
        {
          orderNumber: "TR-AN-006",
          idempotencyKey: crypto.randomUUID(),
          userId: custA!.id,
          status: "delivered",
          paymentMethod: "cod",
          paymentStatus: "paid",
          contactName: "Customer A",
          contactPhone: "9876543210",
          contactEmail: "cust-a@example.com",
          shippingAddress: baseShipping,
          itemsSubtotalPaise: 25000,
          discountPaise: 0,
          shippingPaise: 0,
          totalPaise: 25000,
          placedAt: thirtyFiveDaysAgo,
          deliveredAt: thirtyFiveDaysAgo,
        },
      ])
      .returning();

    await db.insert(orderItems).values([
      {
        orderId: ord1!.id,
        productId: prod1!.id,
        variantId: var1!.id,
        sellerId: seller!.id,
        productName: prod1!.name,
        variantName: var1!.name,
        sku: var1!.sku,
        unitPricePaise: 15000,
        unitMrpPaise: 18000,
        quantity: 3,
        lineDiscountPaise: 0,
        lineTotalPaise: 45000,
      },
      {
        orderId: ord2!.id,
        productId: prod2!.id,
        variantId: var2!.id,
        sellerId: seller!.id,
        productName: prod2!.name,
        variantName: var2!.name,
        sku: var2!.sku,
        unitPricePaise: 30000,
        unitMrpPaise: 35000,
        quantity: 1,
        lineDiscountPaise: 0,
        lineTotalPaise: 30000,
      },
      {
        orderId: ord6!.id,
        productId: prod1!.id,
        variantId: var1!.id,
        sellerId: seller!.id,
        productName: prod1!.name,
        variantName: var1!.name,
        sku: var1!.sku,
        unitPricePaise: 25000,
        unitMrpPaise: 25000,
        quantity: 1,
        lineDiscountPaise: 0,
        lineTotalPaise: 25000,
      },
    ]);

    const res = await getDashboardAnalytics({ range: "30d", includePii: false });

    expect(res.totalOrders).toBe(5);
    expect(res.previousTotalOrders).toBe(1);
    expect(res.paidRevenuePaise).toBe(75000);
    expect(res.previousPaidRevenuePaise).toBe(25000);
    expect(res.paidRevenueDeltaPercent).toBe(200);
    expect(res.todaysOrdersIst).toBe(4);
    expect(res.pendingOrdersCount).toBe(2);
    expect(res.deliveredOrdersCount).toBe(1);
    expect(res.customersCount).toBe(2);
    expect(res.activeProductsCount).toBe(2);
    expect(res.lowStockVariantsCount).toBe(1);
    expect(res.outOfStockVariantsCount).toBe(1);
    expect(res.placeholderContentCount).toBe(1);

    // Real DB series only
    expect(res.revenueByDay).toHaveLength(1);
    expect(res.revenueByDay[0]?.revenuePaise).toBe(75000);
    expect(res.ordersByDay).toHaveLength(2);

    // Category & top products
    expect(res.revenueByCategory).toHaveLength(2);
    expect(res.revenueByCategory[0]?.categoryName).toBe("Spices");
    expect(res.revenueByCategory[0]?.revenuePaise).toBe(45000);
    expect(res.topProducts[0]?.productName).toBe("Turmeric Pack");
    expect(res.topProducts[0]?.unitsSold).toBe(3);

    // PII masking on recent registrations when includePii = false
    expect(res.recentRegistrations).toHaveLength(2);
    expect(res.recentRegistrations[0]?.email).toContain("***@example.com");

    // Empty custom range returns empty arrays (no placeholder series)
    const emptyCustom = await getDashboardAnalytics({
      range: "custom",
      from: "2020-01-01",
      to: "2020-01-07",
    });
    expect(emptyCustom.paidRevenuePaise).toBe(0);
    expect(emptyCustom.totalOrders).toBe(0);
    expect(emptyCustom.revenueByDay).toEqual([]);
    expect(emptyCustom.ordersByDay).toEqual([]);
  });

  it("enforces operations_manager RBAC across catalog, categories, inventory, and global admin search PII masking", async () => {
    await runSeed({ silent: true });

    const opsCtx = await createStaffMember({
      name: "Ops Tester",
      email: "ops-rbac@tokrie.local",
      roleKey: "operations_manager",
    });
    const adminCtx = await createStaffMember({
      name: "Admin Tester",
      email: "admin-rbac@tokrie.local",
      roleKey: "admin",
    });

    const [cat] = await db
      .select({ id: categories.id })
      .from(categories)
      .limit(1);
    const [seller] = await db
      .select({ id: sellers.id })
      .from(sellers)
      .limit(1);

    // Ops manager can view products & inventory and adjust inventory
    const prodList = await listAdminProducts(
      opsCtx,
      parseAdminProductFilters({}),
    );
    expect(prodList.total).toBeGreaterThan(0);

    const invList = await listAdminInventory(
      opsCtx,
      parseAdminInventoryFilters({}),
    );
    expect(invList.total).toBeGreaterThan(0);

    const targetVar = invList.rows[0]!;
    const adjRes = await adjustInventory(opsCtx, {
      variantId: targetVar.variantId,
      mode: "delta",
      amount: 5,
      reason: "restock",
      note: "Ops manager restock check",
    });
    expect(adjRes.onHand).toBe(targetVar.onHand + 5);

    // Ops manager gets FORBIDDEN on creating/editing products or deleting categories
    await expect(
      createProduct(opsCtx, {
        name: "Unauthorized Product",
        slug: "unauthorized-product",
        description: "",
        categoryId: cat!.id,
        sellerId: seller!.id,
        status: "draft",
        isFeatured: false,
        isBestseller: false,
        isDemo: false,
        tags: [],
        specifications: [],
        variants: [
          {
            sku: "UNAUTH-1",
            name: "Default",
            optionValues: {},
            mrpPaise: 10000,
            pricePaise: 9000,
            isDefault: true,
            isActive: true,
          },
        ],
        images: [],
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      archiveProduct(opsCtx, prodList.rows[0]!.id),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      createCategory(opsCtx, {
        name: "Unauthorized Cat",
        slug: "unauthorized-cat",
        isActive: true,
        sortOrder: 99,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(deleteCategory(opsCtx, cat!.id)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });

    // Global Admin Search RBAC + PII masking
    const opsSearchCust = await globalAdminSearch(opsCtx, "customer1");
    expect(opsSearchCust.customers).toEqual([]); // ops lacks customers.read

    const opsSearchProd = await globalAdminSearch(opsCtx, "TR-DEMO-001");
    expect(opsSearchProd.products.length).toBeGreaterThan(0);
    expect(opsSearchProd.products[0]?.matchedSku).toContain("TR-DEMO-001");

    const adminSearchCust = await globalAdminSearch(adminCtx, "customer1");
    expect(adminSearchCust.customers.length).toBe(1);
    expect(adminSearchCust.customers[0]?.piiMasked).toBe(false);
    expect(adminSearchCust.customers[0]?.email).toBe("customer1@tokrie.local");

    // Staff with customers.read but WITHOUT customers.read_pii gets masked email & phone
    const [opsRole] = await db
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.key, "operations_manager"))
      .limit(1);
    const { permissions: permsTable, rolePermissions } = await import(
      "@/server/db/schema/rbac"
    );
    const [custReadPerm] = await db
      .select({ id: permsTable.id })
      .from(permsTable)
      .where(eq(permsTable.key, "customers.read"))
      .limit(1);
    await db.insert(rolePermissions).values({
      roleId: opsRole!.id,
      permissionId: custReadPerm!.id,
    });

    const opsWithCustRead = await loadStaffContextForUser(opsCtx.user);
    const maskedSearch = await globalAdminSearch(opsWithCustRead, "customer1");
    expect(maskedSearch.customers).toHaveLength(1);
    expect(maskedSearch.customers[0]?.piiMasked).toBe(true);
    expect(maskedSearch.customers[0]?.email).toBe("cu***@tokrie.local");
    expect(maskedSearch.customers[0]?.phone).toBe("******0001");
  });

  it("blocks inventory adjustments below reserved quantity and records movements & audit on valid adjustments", async () => {
    await runSeed({ silent: true });

    const opsCtx = await createStaffMember({
      name: "Ops Inv",
      email: "ops-inv@tokrie.local",
      roleKey: "operations_manager",
    });

    const [variant] = await db
      .select({ id: productVariants.id })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(products.slug, "demo-mango-pickle-mustard-oil"))
      .limit(1);

    await db
      .update(inventory)
      .set({ onHand: 10, reserved: 4 })
      .where(eq(inventory.variantId, variant!.id));

    // Set below reserved -> VALIDATION error
    await expect(
      adjustInventory(opsCtx, {
        variantId: variant!.id,
        mode: "set",
        amount: 3,
        reason: "adjustment",
        note: "Attempt below reserved",
      }),
    ).rejects.toSatisfy(
      (err: unknown) =>
        err instanceof AppError &&
        err.code === "VALIDATION" &&
        err.message.includes("Cannot set stock below reserved quantity"),
    );

    // Delta pushing below reserved -> VALIDATION error
    await expect(
      adjustInventory(opsCtx, {
        variantId: variant!.id,
        mode: "delta",
        amount: -7,
        reason: "damage",
        note: "Attempt delta below reserved",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });

    // Valid set down to exact reserved (4) -> succeeds
    const res = await adjustInventory(opsCtx, {
      variantId: variant!.id,
      mode: "set",
      amount: 4,
      reason: "damage",
      note: "Damaged jars removed",
    });
    expect(res.onHand).toBe(4);
    expect(res.available).toBe(0);
    expect(res.deltaOnHand).toBe(-6);

    const moves = await getVariantInventoryMovements(opsCtx, variant!.id);
    expect(moves[0]?.deltaOnHand).toBe(-6);
    expect(moves[0]?.reason).toBe("damage");
    expect(moves[0]?.actorName).toBe("Ops Inv");

    const audits = await db
      .select()
      .from(adminAuditLogs)
      .where(
        and(
          eq(adminAuditLogs.entityType, "inventory"),
          eq(adminAuditLogs.entityId, variant!.id),
        ),
      )
      .orderBy(desc(adminAuditLogs.createdAt));
    expect(audits).toHaveLength(1);
    expect(audits[0]?.action).toBe("inventory.adjust");
  });

  it("archives products out of storefront, enforces order-history delete protection, and reflects variant price updates in quote()", async () => {
    await runSeed({ silent: true });

    const adminCtx = await createStaffMember({
      name: "Catalog Admin",
      email: "cat-admin@tokrie.local",
      roleKey: "admin",
    });

    const [cat] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, "pickles-and-chutneys"))
      .limit(1);
    const [seller] = await db
      .select({ id: sellers.id })
      .from(sellers)
      .where(eq(sellers.slug, "demo-pickle-kitchen"))
      .limit(1);

    // 1. Create a fresh active product via admin service
    const created = await createProduct(adminCtx, {
      name: "Admin Created Lime Pickle",
      slug: "admin-created-lime-pickle",
      shortDescription: "Fresh tangy lime pickle",
      description: "Crafted in small batches.",
      categoryId: cat!.id,
      sellerId: seller!.id,
      status: "active",
      isFeatured: false,
      isBestseller: false,
      isDemo: true,
      tags: ["lime", "pickle"],
      specifications: [{ label: "Pack", value: "Glass Jar" }],
      variants: [
        {
          sku: "TR-ADM-LIME-250",
          name: "250 g",
          optionValues: { Weight: "250 g" },
          mrpPaise: 20000,
          pricePaise: 15000,
          weightGrams: 250,
          isDefault: true,
          isActive: true,
          initialOnHand: 12,
          lowStockThreshold: 3,
        },
      ],
      images: [
        {
          url: "/images/placeholders/spice-jar.svg",
          alt: "Lime pickle jar",
          isPlaceholder: true,
        },
      ],
    });

    const detailBefore = await getAdminProductById(adminCtx, created.id);
    expect(detailBefore).not.toBeNull();
    const variantId = detailBefore!.variants[0]!.id;

    // Verify quote() uses ₹150 (15000 paise)
    const quoteBefore = await quote({
      lines: [{ variantId, quantity: 2 }],
    });
    expect(quoteBefore.itemsSubtotalPaise).toBe(30000);

    // 2. Update variant price from 15000 -> 18500 and slug -> new slug
    await updateProduct(adminCtx, {
      id: created.id,
      name: "Admin Created Lime Pickle",
      slug: "admin-lime-pickle-v2",
      shortDescription: "Fresh tangy lime pickle",
      description: "Crafted in small batches.",
      categoryId: cat!.id,
      sellerId: seller!.id,
      status: "active",
      isFeatured: false,
      isBestseller: false,
      isDemo: true,
      tags: ["lime", "pickle"],
      specifications: [{ label: "Pack", value: "Glass Jar" }],
      variants: [
        {
          id: variantId,
          sku: "TR-ADM-LIME-250",
          name: "250 g",
          optionValues: { Weight: "250 g" },
          mrpPaise: 22000,
          pricePaise: 18500,
          weightGrams: 250,
          isDefault: true,
          isActive: true,
        },
      ],
      images: [
        {
          url: "/images/placeholders/spice-jar.svg",
          alt: "Lime pickle jar",
          isPlaceholder: true,
        },
      ],
    });

    // Next quote() subtotal reflects updated variant price cleanly (2 * 18500 = 37000)
    const quoteAfter = await quote({
      lines: [{ variantId, quantity: 2 }],
    });
    expect(quoteAfter.itemsSubtotalPaise).toBe(37000);

    // Audit recorded price change
    const [updateAudit] = await db
      .select()
      .from(adminAuditLogs)
      .where(
        and(
          eq(adminAuditLogs.entityId, created.id),
          eq(adminAuditLogs.action, "product.update"),
        ),
      )
      .orderBy(desc(adminAuditLogs.createdAt))
      .limit(1);
    expect(updateAudit?.before).toMatchObject({ minPricePaise: 15000 });
    expect(updateAudit?.after).toMatchObject({ minPricePaise: 18500 });

    // Old slug redirect works while active
    const redirectLookup = await getProductDetailBySlug(
      "admin-created-lime-pickle",
    );
    expect(redirectLookup).toEqual({
      status: "redirect",
      slug: "admin-lime-pickle-v2",
    });

    // 3. Archiving hides product from listProducts and makes PDP return not_found
    await archiveProduct(adminCtx, created.id);

    const pdpArchived = await getProductDetailBySlug("admin-lime-pickle-v2");
    expect(pdpArchived.status).toBe("not_found");

    const storeListing = await listProducts(
      parseCatalogFilters({ q: "Admin Created Lime Pickle" }),
    );
    expect(storeListing.items.some((p) => p.id === created.id)).toBe(false);

    // 4. Restore & delete unused product works cleanly
    await restoreProduct(adminCtx, created.id, "active");
    const pdpRestored = await getProductDetailBySlug("admin-lime-pickle-v2");
    expect(pdpRestored.status).toBe("found");

    await deleteProduct(adminCtx, created.id);
    const deletedRedirects = await db
      .select()
      .from(slugRedirects)
      .where(eq(slugRedirects.entityId, created.id));
    expect(deletedRedirects).toHaveLength(0);

    // 5. Product with existing orders CANNOT be deleted (and CAN be archived)
    const [cust] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, "customer1@tokrie.local"))
      .limit(1);
    const [existingProd] = await db
      .select({
        id: products.id,
        sellerId: products.sellerId,
        name: products.name,
      })
      .from(products)
      .where(eq(products.slug, "demo-mango-pickle-mustard-oil"))
      .limit(1);
    const [existingVar] = await db
      .select({
        id: productVariants.id,
        name: productVariants.name,
        sku: productVariants.sku,
        pricePaise: productVariants.pricePaise,
        mrpPaise: productVariants.mrpPaise,
      })
      .from(productVariants)
      .where(eq(productVariants.productId, existingProd!.id))
      .limit(1);

    const [placedOrder] = await db
      .insert(orders)
      .values({
        orderNumber: "TR-DEL-GUARD-1",
        idempotencyKey: crypto.randomUUID(),
        userId: cust!.id,
        status: "placed",
        paymentMethod: "cod",
        paymentStatus: "unpaid",
        contactName: "Customer One",
        contactPhone: "9000020001",
        contactEmail: "customer1@tokrie.local",
        shippingAddress: {
          label: "Home",
          fullName: "Customer One",
          phone: "9000020001",
          line1: "Main Road",
          city: "Ramgarh",
          district: "Ramgarh",
          state: "Jharkhand",
          pincode: "829122",
        },
        itemsSubtotalPaise: existingVar!.pricePaise,
        discountPaise: 0,
        shippingPaise: 0,
        totalPaise: existingVar!.pricePaise,
      })
      .returning({ id: orders.id });

    await db.insert(orderItems).values({
      orderId: placedOrder!.id,
      productId: existingProd!.id,
      variantId: existingVar!.id,
      sellerId: existingProd!.sellerId,
      productName: existingProd!.name,
      variantName: existingVar!.name,
      sku: existingVar!.sku,
      unitPricePaise: existingVar!.pricePaise,
      unitMrpPaise: existingVar!.mrpPaise,
      quantity: 1,
      lineDiscountPaise: 0,
      lineTotalPaise: existingVar!.pricePaise,
    });

    await expect(
      deleteProduct(adminCtx, existingProd!.id),
    ).rejects.toMatchObject({ code: "CONFLICT" });

    const archivedOrdered = await archiveProduct(adminCtx, existingProd!.id);
    expect(archivedOrdered.id).toBe(existingProd!.id);
  });

  it("manages categories tree, enforces delete blocks when non-empty, and persists sortOrder", async () => {
    await runSeed({ silent: true });

    const adminCtx = await createStaffMember({
      name: "Category Admin",
      email: "cat-mgr@tokrie.local",
      roleKey: "admin",
    });

    const initialTree = await listAdminCategories(adminCtx);
    expect(initialTree.length).toBeGreaterThanOrEqual(2);

    // Deleting a non-empty parent category (with children) fails cleanly
    await expect(
      deleteCategory(adminCtx, initialTree[0]!.id),
    ).rejects.toMatchObject({ code: "CONFLICT" });

    // Deleting a subcategory with products fails cleanly
    const subWithProducts = initialTree[0]!.children.find(
      (c) => c.directProductCount > 0,
    );
    expect(subWithProducts).toBeDefined();
    await expect(
      deleteCategory(adminCtx, subWithProducts!.id),
    ).rejects.toMatchObject({ code: "CONFLICT" });

    // Create + reorder + delete empty category
    const newParent = await createCategory(adminCtx, {
      name: "Test Empty Category",
      slug: "test-empty-category",
      isActive: true,
      sortOrder: 99,
    });

    const reorderRes = await reorderCategory(adminCtx, newParent.id, "up");
    expect(reorderRes.updated).toBe(true);

    const afterReorder = await listAdminCategories(adminCtx);
    const lastTwo = afterReorder.slice(-2);
    expect(lastTwo[0]?.id).toBe(newParent.id);

    await deleteCategory(adminCtx, newParent.id);
    const afterDelete = await listAdminCategories(adminCtx);
    expect(afterDelete.some((c) => c.id === newParent.id)).toBe(false);
  });
});

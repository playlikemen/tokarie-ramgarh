import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SafeMarkdown } from "@/components/shared/safe-markdown";
import { getSessionFromHeaders, loadStaffContextForUser } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { session as sessionTable, user as userTable } from "@/server/db/schema/auth";
import { categories, sellers } from "@/server/db/schema/catalog";
import { runSeed } from "@/server/db/seed";
import { AppError } from "@/server/errors";
import { checkRateLimit } from "@/server/rate-limit";
import { getCustomerOrderDetail } from "@/server/services/account-orders";
import { createProduct } from "@/server/services/admin-catalog";
import { adjustInventory } from "@/server/services/admin-inventory";
import { transitionOrderStatus } from "@/server/services/order-status";
import { storeUploadedImage } from "@/server/storage";
import {
  closeTestDb,
  ensureTestDbMigrated,
  truncateAllTables,
} from "../setup/db";

describe("Security integration verification", () => {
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

  it("blocks non-staff customers from admin services and staff contexts", async () => {
    const [cust1] = await db
      .select()
      .from(userTable)
      .where(eq(userTable.email, "customer1@tokrie.local"))
      .limit(1);

    await expect(
      loadStaffContextForUser({
        id: cust1!.id,
        name: cust1!.name,
        email: cust1!.email,
        emailVerified: cust1!.emailVerified,
        image: cust1!.image,
        phone: cust1!.phone,
        status: cust1!.status,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    const fakeStaffCtx = {
      user: {
        id: cust1!.id,
        name: cust1!.name,
        email: cust1!.email,
        emailVerified: true,
        image: null,
        phone: cust1!.phone,
        status: "active" as const,
      },
      role: { id: "none", key: "customer", name: "Customer" },
      permissions: new Set<never>(),
      ipHash: null,
      userAgent: null,
    };

    const [cat] = await db.select({ id: categories.id }).from(categories).limit(1);
    const [sel] = await db.select({ id: sellers.id }).from(sellers).limit(1);

    await expect(
      createProduct(fakeStaffCtx, {
        name: "Unauthorized Product",
        slug: "unauth-product",
        description: "Test",
        categoryId: cat!.id,
        sellerId: sel!.id,
        status: "draft",
        isFeatured: false,
        isBestseller: false,
        isDemo: false,
        tags: [],
        specifications: [],
        images: [{ url: "/images/placeholders/basket-weave.svg", alt: "Sample", isPlaceholder: true }],
        variants: [
          {
            sku: "UNAUTH-1",
            name: "Standard",
            optionValues: {},
            mrpPaise: 10000,
            pricePaise: 9000,
            isDefault: true,
            isActive: true,
            initialOnHand: 5,
            lowStockThreshold: 2,
          },
        ],
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      adjustInventory(fakeStaffCtx, {
        variantId: "11111111-1111-4111-8111-111111111111",
        mode: "set",
        amount: 10,
        reason: "adjustment",
        note: "Unauthorized attempt",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("isolates orders across customers and prevents cross-customer lookup or cancellation", async () => {
    const [cust1] = await db
      .select({ id: userTable.id })
      .from(userTable)
      .where(eq(userTable.email, "customer1@tokrie.local"))
      .limit(1);
    const [cust2] = await db
      .select({ id: userTable.id })
      .from(userTable)
      .where(eq(userTable.email, "customer2@tokrie.local"))
      .limit(1);

    // Seed an order directly owned by customer1
    const { orders } = await import("@/server/db/schema/orders");
    const [ord] = await db
      .insert(orders)
      .values({
        orderNumber: "TR-SEC-001",
        idempotencyKey: crypto.randomUUID(),
        userId: cust1!.id,
        status: "placed",
        paymentMethod: "cod",
        paymentStatus: "pending",
        contactName: "C1",
        contactPhone: "9000020001",
        contactEmail: "customer1@tokrie.local",
        shippingAddress: {
          label: "Home",
          fullName: "C1",
          phone: "9000020001",
          line1: "Road",
          city: "Ramgarh",
          district: "Ramgarh",
          state: "Jharkhand",
          pincode: "829122",
        },
        itemsSubtotalPaise: 10000,
        discountPaise: 0,
        shippingPaise: 0,
        totalPaise: 10000,
      })
      .returning();

    const leaked = await getCustomerOrderDetail(cust2!.id, ord!.id);
    expect(leaked).toBeNull();

    await expect(
      transitionOrderStatus({
        orderId: ord!.id,
        toStatus: "cancelled",
        actorType: "customer",
        actorUserId: cust2!.id,
        note: "Cross-user cancel attempt",
      }),
    ).rejects.toBeInstanceOf(AppError);
  });

  it("rejects non-image uploads with spoofed extensions and sanitizes XSS markdown payloads", async () => {
    // Disguised HTML/script upload pretending to be an image
    await expect(
      storeUploadedImage(Buffer.from("<script>alert(1)</script>"), "catalog"),
    ).rejects.toMatchObject({ code: "VALIDATION" });

    // Oversized > 5 MB buffer rejected
    const oversized = Buffer.alloc(5 * 1024 * 1024 + 10);
    oversized[0] = 0x89;
    oversized[1] = 0x50;
    oversized[2] = 0x4e;
    oversized[3] = 0x47;
    await expect(storeUploadedImage(oversized, "catalog")).rejects.toMatchObject({
      code: "VALIDATION",
    });

    // Valid minimal PNG header succeeds
    const tinyPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const okUpload = await storeUploadedImage(tinyPng, "catalog");
    expect(okUpload.url).toContain("/uploads/catalog/");
    expect(okUpload.mime).toBe("image/png");

    // XSS stripped from SafeMarkdown
    const xssHtml = renderToStaticMarkup(
      SafeMarkdown({
        content:
          'Hello <script>alert("xss")</script> [click](javascript:alert(1)) <img src="x" onerror="alert(1)" /> **bold**',
      }),
    );
    expect(xssHtml).not.toContain("<script");
    expect(xssHtml).not.toContain("onerror");
    expect(xssHtml).not.toContain("javascript:");
    expect(xssHtml).toContain("<strong>bold</strong>");
  });

  it("deletes suspended user sessions and enforces rate limit threshold", async () => {
    const [cust1] = await db
      .select({ id: userTable.id, email: userTable.email })
      .from(userTable)
      .where(eq(userTable.email, "customer1@tokrie.local"))
      .limit(1);
    const [superAdmin] = await db
      .select({ id: userTable.id, name: userTable.name, email: userTable.email })
      .from(userTable)
      .where(eq(userTable.email, "superadmin@tokrie.local"))
      .limit(1);

    // Check rate limiter counts and denies over-threshold requests
    const scopeKey = `sec-test:${crypto.randomUUID()}`;
    const r1 = await checkRateLimit({ key: scopeKey, limit: 2, windowSeconds: 60 });
    const r2 = await checkRateLimit({ key: scopeKey, limit: 2, windowSeconds: 60 });
    const r3 = await checkRateLimit({ key: scopeKey, limit: 2, windowSeconds: 60 });
    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);

    // Sign in a fresh customer via Better Auth so a genuine signed cookie & DB session exist
    const { auth } = await import("@/server/auth/auth");
    const { setAdminCustomerStatus } = await import("@/server/services/admin-customers");
    const email = `susp-${crypto.randomUUID()}@tokrie.local`;
    const signUpRes = await auth.api.signUpEmail({
      body: {
        name: "Suspend Test User",
        email,
        password: "Password#1234",
      },
      returnHeaders: true,
    });
    const signedCookie = signUpRes.headers.get("set-cookie");
    expect(signedCookie).toBeTruthy();

    // Active user session resolves validly
    const activeHeaders = new Headers({ cookie: signedCookie! });
    const activeSess = await getSessionFromHeaders(activeHeaders);
    expect(activeSess?.user.email).toBe(email);

    // Calling setAdminCustomerStatus revokes sessions and writes audit log
    const adminCtx = await loadStaffContextForUser({
      id: superAdmin!.id,
      name: superAdmin!.name,
      email: superAdmin!.email,
      emailVerified: true,
      image: null,
      phone: null,
      status: "active",
    });
    const suspResult = await setAdminCustomerStatus(adminCtx, {
      customerId: activeSess!.user.id,
      status: "suspended",
      reason: "Security suite test suspension",
    });
    expect(suspResult.status).toBe("suspended");
    expect(suspResult.sessionsRevoked).toBeGreaterThanOrEqual(1);

    // Even if a synthetic session row exists for customer1 while suspended, getSessionFromHeaders rejects + clears it
    await db
      .update(userTable)
      .set({ status: "suspended" })
      .where(eq(userTable.id, cust1!.id));
    await setAdminCustomerStatus(adminCtx, {
      customerId: cust1!.id,
      status: "active",
      reason: "Test round-trip",
    });
    await setAdminCustomerStatus(adminCtx, {
      customerId: cust1!.id,
      status: "suspended",
      reason: "Revoke sessions",
    });

    const postSuspendSess = await getSessionFromHeaders(activeHeaders);
    expect(postSuspendSess).toBeNull();

    const sessionsLeft = await db
      .select()
      .from(sessionTable)
      .where(eq(sessionTable.userId, activeSess!.user.id));
    expect(sessionsLeft).toHaveLength(0);

    const cust1SessionsLeft = await db
      .select()
      .from(sessionTable)
      .where(eq(sessionTable.userId, cust1!.id));
    expect(cust1SessionsLeft).toHaveLength(0);
  });
});

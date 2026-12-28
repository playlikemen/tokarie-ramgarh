import { eq } from "drizzle-orm";
import * as nextCache from "next/cache";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { parseCatalogFilters } from "@/lib/catalog-filters";
import { auth } from "@/server/auth/auth";
import {
  loadStaffContextForUser,
  type SessionUser,
  type StaffContext,
} from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { user as userTable } from "@/server/db/schema/auth";
import { sellers } from "@/server/db/schema/catalog";
import { roles } from "@/server/db/schema/rbac";
import { runSeed } from "@/server/db/seed";
import { AppError } from "@/server/errors";
import { assertCan, can } from "@/server/rbac/can";
import {
  updateContentPageAction,
  updateHomepageSettingsAction,
} from "@/server/actions/admin/content";
import { listAdminAuditLogs } from "@/server/services/admin-audit";
import {
  getAdminInboxOverview,
  markAdminInquiryRead,
  toggleNewsletterSubscriberStatus,
} from "@/server/services/admin-inbox";
import { getDashboardAnalytics } from "@/server/services/analytics";
import { subscribeNewsletter } from "@/server/actions/newsletter";
import { submitContactMessage } from "@/server/services/content";
import {
  getAdminContentOverview,
  updateContentPage,
} from "@/server/services/admin-content";
import { bulkImportDeliveryZones } from "@/server/services/admin-localities";
import {
  createCustomRole,
  promoteOrAddStaff,
  updateRolePermissions,
  updateStaffMember,
} from "@/server/services/admin-rbac";
import {
  approveSellerSubmission,
  createSeller,
  toggleSellerStatus,
  updateSeller,
} from "@/server/services/admin-sellers";
import { listProducts } from "@/server/services/catalog";
import { getContentPageBySlug } from "@/server/services/content";
import {
  createSellerSubmission,
  getSellerDetailBySlug,
} from "@/server/services/sellers";
import { getHomepageSettings } from "@/server/services/settings";
import {
  closeTestDb,
  ensureTestDbMigrated,
  truncateAllTables,
} from "../setup/db";

const mockedState = vi.hoisted(() => ({
  headers: new Headers(),
}));

vi.mock("next/headers", () => ({
  headers: async () => mockedState.headers,
}));

function extractCookieHeader(res: Response): string {
  const setCookie = res.headers.getSetCookie?.() ?? [];
  if (setCookie.length > 0) {
    return setCookie.map((c) => c.split(";")[0]).join("; ");
  }
  const single = res.headers.get("set-cookie");
  return single ? (single.split(";")[0] ?? "") : "";
}

async function getStaffContextByEmail(email: string): Promise<StaffContext> {
  const [u] = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      emailVerified: userTable.emailVerified,
      image: userTable.image,
      phone: userTable.phone,
      status: userTable.status,
    })
    .from(userTable)
    .where(eq(userTable.email, email))
    .limit(1);

  if (!u) {
    throw new Error(`Seeded user not found: ${email}`);
  }
  const sessionUser: SessionUser = u;
  return loadStaffContextForUser(sessionUser);
}

async function markEmailVerified(email: string): Promise<void> {
  await db
    .update(userTable)
    .set({ emailVerified: true })
    .where(eq(userTable.email, email));
}

describe("Phase 12 — Admin Sellers, Content, Settings, Staff, Roles & Audit", () => {
  beforeAll(async () => {
    await ensureTestDbMigrated();
  });

  beforeEach(async () => {
    vi.restoreAllMocks();
    mockedState.headers = new Headers();
    await truncateAllTables();
    await runSeed({ silent: true });
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it("blocks deactivating or demoting the last active super_admin and locks super_admin role", async () => {
    const superCtx = await getStaffContextByEmail("superadmin@tokrie.local");

    const [superRole] = await db
      .select()
      .from(roles)
      .where(eq(roles.key, "super_admin"))
      .limit(1);
    const [adminRole] = await db
      .select()
      .from(roles)
      .where(eq(roles.key, "admin"))
      .limit(1);

    expect(superRole).toBeDefined();
    expect(adminRole).toBeDefined();

    // Staff can never change their own staff record
    await expect(
      updateStaffMember(superCtx, {
        userId: superCtx.user.id,
        roleId: superRole!.id,
        isActive: false,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      updateStaffMember(superCtx, {
        userId: superCtx.user.id,
        roleId: adminRole!.id,
        isActive: true,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      promoteOrAddStaff(superCtx, {
        email: "superadmin@tokrie.local",
        roleId: adminRole!.id,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    // super_admin role itself is locked from modification
    await expect(
      updateRolePermissions(superCtx, {
        id: superRole!.id,
        name: "Super Admin Modified",
        description: "Attempted change",
        permissions: ["dashboard.view"],
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    // Unverified emails cannot receive staff access
    await expect(
      promoteOrAddStaff(superCtx, {
        email: "customer2@tokrie.local",
        roleId: adminRole!.id,
      }),
    ).rejects.toMatchObject({ code: "CONFLICT" });

    // A second super_admin can deactivate the first, but not themselves
    await markEmailVerified("admin@tokrie.local");
    await promoteOrAddStaff(superCtx, {
      email: "admin@tokrie.local",
      roleId: superRole!.id,
    });

    const secondSuperCtx = await getStaffContextByEmail("admin@tokrie.local");
    const deactivatedFirst = await updateStaffMember(secondSuperCtx, {
      userId: superCtx.user.id,
      roleId: superRole!.id,
      isActive: false,
    });
    expect(deactivatedFirst.isActive).toBe(false);

    await expect(
      updateStaffMember(secondSuperCtx, {
        userId: secondSuperCtx.user.id,
        roleId: superRole!.id,
        isActive: false,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("prevents staff managers from granting roles or permissions they do not hold", async () => {
    const superCtx = await getStaffContextByEmail("superadmin@tokrie.local");
    const [superRole] = await db
      .select()
      .from(roles)
      .where(eq(roles.key, "super_admin"))
      .limit(1);
    const [adminRole] = await db
      .select()
      .from(roles)
      .where(eq(roles.key, "admin"))
      .limit(1);

    const managerRole = await createCustomRole(superCtx, {
      key: "staff_manager",
      name: "Staff Manager",
      description: "Manages staff and roles only.",
      permissions: ["dashboard.view", "staff.manage", "roles.manage"],
    });
    await markEmailVerified("customer1@tokrie.local");
    await markEmailVerified("customer2@tokrie.local");
    await promoteOrAddStaff(superCtx, {
      email: "customer1@tokrie.local",
      roleId: managerRole.id,
    });
    const managerCtx = await getStaffContextByEmail("customer1@tokrie.local");

    await expect(
      promoteOrAddStaff(managerCtx, {
        email: "customer2@tokrie.local",
        roleId: superRole!.id,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      promoteOrAddStaff(managerCtx, {
        email: "customer2@tokrie.local",
        roleId: adminRole!.id,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      updateStaffMember(managerCtx, {
        userId: superCtx.user.id,
        roleId: managerRole.id,
        isActive: true,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      createCustomRole(managerCtx, {
        key: "escalated",
        name: "Escalated",
        description: "",
        permissions: ["dashboard.view", "settings.write"],
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      updateRolePermissions(managerCtx, {
        id: managerRole.id,
        name: managerRole.name,
        description: "",
        permissions: ["dashboard.view", "staff.manage", "roles.manage"],
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    const peerRole = await createCustomRole(managerCtx, {
      key: "dashboard_viewer",
      name: "Dashboard Viewer",
      description: "",
      permissions: ["dashboard.view"],
    });
    const promoted = await promoteOrAddStaff(managerCtx, {
      email: "customer2@tokrie.local",
      roleId: peerRole.id,
    });
    expect(promoted.roleId).toBe(peerRole.id);
  });

  it("enforces custom role permissions accurately via can(), assertCan(), and service guards", async () => {
    const superCtx = await getStaffContextByEmail("superadmin@tokrie.local");

    const createdRole = await createCustomRole(superCtx, {
      key: "content_curator",
      name: "Content Curator",
      description: "Can only edit pages and homepage content.",
      permissions: ["dashboard.view", "content.write"],
    });

    await markEmailVerified("customer1@tokrie.local");
    await promoteOrAddStaff(superCtx, {
      email: "customer1@tokrie.local",
      roleId: createdRole.id,
    });

    const curatorCtx = await getStaffContextByEmail("customer1@tokrie.local");
    expect(curatorCtx.role.key).toBe("content_curator");
    expect(can(curatorCtx, "content.write")).toBe(true);
    expect(can(curatorCtx, "sellers.write")).toBe(false);
    expect(can(curatorCtx, "settings.write")).toBe(false);
    expect(() => assertCan(curatorCtx, "content.write")).not.toThrow();
    expect(() => assertCan(curatorCtx, "sellers.write")).toThrow(AppError);

    // Permitted service call succeeds
    const updatedPage = await updateContentPage(curatorCtx, {
      slug: "about",
      title: "About Ramgarh की Tokrie",
      body: "Verified custom copy written by Content Curator.",
      seoTitle: "About",
      seoDescription: "Verified marketplace about page.",
    });
    expect(updatedPage.body).toContain("Content Curator");

    // Unauthorized service call is rejected with FORBIDDEN
    await expect(
      createSeller(curatorCtx, {
        businessName: "Unauthorized Seller",
        slug: "",
        contactPerson: "Someone",
        phone: "9876543210",
        email: "",
        description: "",
        story: "",
        addressLine: "",
        localityId: null,
        pincode: null,
        profileImageUrl: null,
        logoUrl: null,
        status: "pending",
        verification: "unverified",
        isFeatured: false,
        isDemo: false,
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    // Updating custom role adds sellers.write
    await updateRolePermissions(superCtx, {
      id: createdRole.id,
      name: "Content & Seller Curator",
      description: "Expanded role",
      permissions: ["dashboard.view", "content.write", "sellers.write"],
    });
    const refreshedCtx = await getStaffContextByEmail("customer1@tokrie.local");
    expect(can(refreshedCtx, "sellers.write")).toBe(true);
  });

  it("hides seller profile and their products on deactivation, tracks slug redirects, and handles submissions", async () => {
    const superCtx = await getStaffContextByEmail("superadmin@tokrie.local");

    const beforeSeller = await getSellerDetailBySlug("demo-pickle-kitchen");
    expect(beforeSeller.status).toBe("found");
    if (beforeSeller.status !== "found") return;
    expect(beforeSeller.seller.productCount).toBeGreaterThan(0);

    const beforeCatalog = await listProducts(
      parseCatalogFilters({ seller: "demo-pickle-kitchen" }),
    );
    expect(beforeCatalog.total).toBeGreaterThan(0);

    // Deactivate seller
    await toggleSellerStatus(superCtx, {
      id: beforeSeller.seller.id,
      status: "inactive",
    });

    const afterSeller = await getSellerDetailBySlug("demo-pickle-kitchen");
    expect(afterSeller.status).toBe("not_found");

    const afterCatalog = await listProducts(
      parseCatalogFilters({ seller: "demo-pickle-kitchen" }),
    );
    expect(afterCatalog.total).toBe(0);
    expect(afterCatalog.items).toHaveLength(0);

    // Reactivate & rename slug -> old slug redirects
    const [sellerRow] = await db
      .select()
      .from(sellers)
      .where(eq(sellers.id, beforeSeller.seller.id))
      .limit(1);

    await updateSeller(superCtx, {
      id: sellerRow!.id,
      businessName: sellerRow!.businessName,
      slug: "demo-pickle-kitchen-renamed",
      contactPerson: sellerRow!.contactPerson,
      phone: sellerRow!.phone,
      email: sellerRow!.email,
      description: sellerRow!.description,
      story: sellerRow!.story,
      addressLine: sellerRow!.addressLine,
      localityId: sellerRow!.localityId,
      pincode: sellerRow!.pincode,
      profileImageUrl: sellerRow!.profileImageUrl,
      logoUrl: sellerRow!.logoUrl,
      status: "active",
      verification: sellerRow!.verification,
      isFeatured: sellerRow!.isFeatured,
      isDemo: sellerRow!.isDemo,
    });

    const redirLookup = await getSellerDetailBySlug("demo-pickle-kitchen");
    expect(redirLookup).toEqual({
      status: "redirect",
      slug: "demo-pickle-kitchen-renamed",
    });

    // Submission approval creates a pending/unverified seller not public until active
    const submission = await createSellerSubmission(
      {
        businessName: "Test Bamboo Workshop",
        contactPerson: "Test Maker",
        phone: "9876501234",
        email: "maker@example.com",
        localityText: "Ramgarh Town",
        localityId: "",
        pincode: "829122",
        productSummary: "Handcrafted woven bamboo baskets and trays.",
        categoryHint: "Handicrafts",
        message: "Looking forward to joining Tokrie.",
        website: "",
      },
      "127.0.0.1",
    );
    expect(submission.id).toBeTruthy();

    const approved = await approveSellerSubmission(superCtx, {
      id: submission.id!,
      reviewNotes: "Verified phone call.",
    });

    const pendingSellerPublic = await getSellerDetailBySlug(
      approved.createdSellerSlug,
    );
    expect(pendingSellerPublic.status).toBe("not_found");
  });

  it("updates homepage settings and content pages via actions, persists changes, and calls cache tags", async () => {
    const email = "ops-content@example.com";
    const password = "StrongPassword123!";
    const signUpRes = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-up/email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Content Super Admin",
          email,
          password,
        }),
      }),
    );
    expect(signUpRes.status).toBe(200);

    const signInRes = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-in/email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      }),
    );
    const cookie = extractCookieHeader(signInRes);
    const superCtx = await getStaffContextByEmail("superadmin@tokrie.local");
    const [superRole] = await db
      .select()
      .from(roles)
      .where(eq(roles.key, "super_admin"))
      .limit(1);

    await markEmailVerified(email);
    await promoteOrAddStaff(superCtx, {
      email,
      roleId: superRole!.id,
    });

    mockedState.headers = new Headers({ cookie });
    const updateTagSpy = vi.spyOn(nextCache, "updateTag");

    const currentHome = await getHomepageSettings();
    const reorderedSections = [...currentHome.sections].reverse();
    const homeActionRes = await updateHomepageSettingsAction({
      hero: {
        ...currentHome.hero,
        title: "Fresh From Ramgarh Makers",
      },
      sections: reorderedSections,
    });

    expect(homeActionRes.ok).toBe(true);
    expect(updateTagSpy).toHaveBeenCalledWith("homepage");
    expect(updateTagSpy).toHaveBeenCalledWith("settings");
    expect(updateTagSpy).toHaveBeenCalledWith("settings:homepage");

    const updatedHome = await getHomepageSettings();
    expect(updatedHome.hero.title).toBe("Fresh From Ramgarh Makers");
    expect(updatedHome.sections[0]?.key).toBe(reorderedSections[0]?.key);

    const pageActionRes = await updateContentPageAction({
      slug: "about",
      title: "About Ramgarh की Tokrie",
      body: "Updated launch-ready About story without placeholder markers.",
      seoTitle: "About Ramgarh की Tokrie",
      seoDescription: "Marketplace story.",
    });

    expect(pageActionRes.ok).toBe(true);
    expect(updateTagSpy).toHaveBeenCalledWith("content");
    expect(updateTagSpy).toHaveBeenCalledWith("content:about");

    const aboutPage = await getContentPageBySlug("about");
    expect(aboutPage?.body).toContain("Updated launch-ready About story");

    const faqMarkerRes = await updateContentPageAction({
      slug: "faq",
      title: "Frequently Asked Questions",
      body: "[[REPLACE BEFORE LAUNCH]] Draft FAQ entry for warning detection.",
      seoTitle: "FAQ",
      seoDescription: "FAQ description.",
    });
    expect(faqMarkerRes.ok).toBe(true);

    const overview = await getAdminContentOverview();
    expect(
      overview.replaceWarnings.some((w) => w.keyOrSlug === "about"),
    ).toBe(false);
    expect(
      overview.replaceWarnings.some((w) => w.keyOrSlug === "faq"),
    ).toBe(true);
  });

  it("imports valid delivery zone CSV rows, reports row errors honestly, and records redacted audit logs", async () => {
    const superCtx = await getStaffContextByEmail("superadmin@tokrie.local");

    const csv = [
      "pincode,isServiceable,codAvailable,etaMinDays,etaMaxDays,shippingFeePaise",
      "829195,true,true,2,4,3900",
      "invalidpin,true,true,2,4,3900",
      "829117,true,false,5,3,4900",
    ].join("\n");

    const importRes = await bulkImportDeliveryZones(superCtx, csv);
    expect(importRes.totalRows).toBe(3);
    expect(importRes.importedCount).toBe(1);
    expect(importRes.createdCount).toBe(1);
    expect(importRes.errors).toHaveLength(2);
    expect(importRes.errors[0]?.row).toBe(3);
    expect(importRes.errors[1]?.row).toBe(4);

    const auditResult = await listAdminAuditLogs({
      entityType: "delivery_zone",
    });
    expect(auditResult.rows.length).toBeGreaterThanOrEqual(1);
    expect(auditResult.rows[0]?.action).toBe("delivery_zone.bulk_import");
  });

  it("surfaces contact inquiries, newsletter subscribers, and launch readiness stats in admin inbox & dashboard", async () => {
    const superCtx = await getStaffContextByEmail("superadmin@tokrie.local");

    await submitContactMessage(
      {
        name: "Asha Devi",
        email: "asha@example.com",
        phone: "9876543210",
        subject: "Bulk festive gift inquiry",
        message: "Looking for 20 pantry gift boxes for our community event.",
        website: "",
      },
      "127.0.0.1",
    );

    const subRes = await subscribeNewsletter({ email: "reader@example.com" });
    expect(subRes.ok).toBe(true);

    const inboxBefore = await getAdminInboxOverview(superCtx);
    expect(inboxBefore.unreadInquiriesCount).toBeGreaterThanOrEqual(1);
    expect(inboxBefore.activeSubscribersCount).toBe(1);
    const contactNotif = inboxBefore.inquiries.find((i) =>
      i.title.includes("Bulk festive gift inquiry"),
    );
    expect(contactNotif).toBeDefined();
    expect(contactNotif?.href).toBe("/admin/inbox");

    await markAdminInquiryRead(superCtx, { id: contactNotif!.id });
    const subRow = inboxBefore.subscribers.find(
      (s) => s.email === "reader@example.com",
    );
    expect(subRow).toBeDefined();

    const toggled = await toggleNewsletterSubscriberStatus(superCtx, {
      id: subRow!.id,
      subscribed: false,
    });
    expect(toggled.unsubscribedAt).not.toBeNull();

    const inboxAfter = await getAdminInboxOverview(superCtx);
    expect(inboxAfter.activeSubscribersCount).toBe(0);
    expect(inboxAfter.unsubscribedCount).toBe(1);

    const analytics = await getDashboardAnalytics({ range: "30d" });
    expect(analytics.demoProductsCount).toBeGreaterThanOrEqual(1);
    expect(typeof analytics.integrations.onlinePayments).toBe("boolean");
  });
});

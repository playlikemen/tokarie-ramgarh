import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GET as exportOrdersRoute } from "@/app/api/admin/orders/export/route";
import { toSafeCsvCell } from "@/lib/csv";
import { auth } from "@/server/auth/auth";
import { requireStaff, requireUser, type StaffContext } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { adminAuditLogs } from "@/server/db/schema/audit";
import { session as sessionTable, user as userTable, userAddresses } from "@/server/db/schema/auth";
import { categories, products } from "@/server/db/schema/catalog";
import { reviews } from "@/server/db/schema/engagement";
import { deliveryZones, localities } from "@/server/db/schema/geo";
import { notifications } from "@/server/db/schema/notifications";
import { orderStatusHistory, orders } from "@/server/db/schema/orders";
import { refunds } from "@/server/db/schema/payments";
import {
  permissions as permissionsTable,
  rolePermissions,
  roles,
  staffMembers,
} from "@/server/db/schema/rbac";
import { runSeed } from "@/server/db/seed";
import { seedOrders } from "@/server/db/seed/orders";
import {
  createAdminCoupon,
  deleteAdminCoupon,
  toggleAdminCouponActive,
  updateAdminCoupon,
} from "@/server/services/admin-coupons";
import {
  generateAdminCustomerPasswordResetLink,
  getAdminCustomerDetail,
  listAdminCustomers,
  setAdminCustomerStatus,
} from "@/server/services/admin-customers";
import {
  bulkMarkOrdersPacked,
  getAdminOrderDetail,
  listAdminOrders,
  refundAdminOrder,
  transitionAdminOrderStatus,
  updateAdminOrderNotes,
  updateAdminOrderShipping,
} from "@/server/services/admin-orders";
import {
  listAdminReviews,
  moderateAdminReview,
} from "@/server/services/admin-reviews";
import { transitionAdminOrderStatusSchema } from "@/server/validators/admin-orders";
import {
  closeTestDb,
  ensureTestDbMigrated,
  truncateAllTables,
} from "../setup/db";

function extractCookieHeader(res: Response): string {
  const setCookie = res.headers.getSetCookie?.() ?? [];
  if (setCookie.length > 0) {
    return setCookie.map((c) => c.split(";")[0]).join("; ");
  }
  const single = res.headers.get("set-cookie");
  return single ? (single.split(";")[0] ?? "") : "";
}

async function signUpAndGetHeaders(params: {
  name: string;
  email: string;
  phone: string;
  password?: string;
}): Promise<{ userId: string; headers: Headers }> {
  const password = params.password ?? "StrongPass#1234";
  const signUpRes = await auth.handler(
    new Request("http://localhost:3000/api/auth/sign-up/email", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: params.name,
        email: params.email,
        password,
        phone: params.phone,
      }),
    }),
  );
  expect(signUpRes.status).toBe(200);
  const json = (await signUpRes.json()) as { user: { id: string } };
  const cookie = extractCookieHeader(signUpRes);
  return {
    userId: json.user.id,
    headers: new Headers({ cookie }),
  };
}

async function createStaffWithRole(params: {
  name: string;
  email: string;
  phone: string;
  roleKey: string;
}): Promise<{ userId: string; headers: Headers; ctx: StaffContext }> {
  const { userId, headers } = await signUpAndGetHeaders(params);
  const [roleRow] = await db
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.key, params.roleKey))
    .limit(1);
  expect(roleRow).toBeDefined();

  await db.insert(staffMembers).values({
    userId,
    roleId: roleRow!.id,
    isActive: true,
  });

  const ctx = await requireStaff(headers);
  return { userId, headers, ctx };
}

describe("Phase 11 — Admin Orders, Invoice, CSV Export, Customers, Coupons & Reviews", () => {
  beforeAll(async () => {
    await ensureTestDbMigrated();
  });

  beforeEach(async () => {
    await truncateAllTables();
    await runSeed({ silent: true });

    const [loc] = await db
      .select({ id: localities.id })
      .from(localities)
      .where(eq(localities.slug, "ramgarh-block"))
      .limit(1);

    await db
      .insert(deliveryZones)
      .values({
        pincode: "829122",
        localityId: loc!.id,
        isServiceable: true,
        codAvailable: true,
        etaMinDays: 2,
        etaMaxDays: 4,
        shippingFeePaise: 4000,
      })
      .onConflictDoUpdate({
        target: deliveryZones.pincode,
        set: {
          localityId: loc!.id,
          isServiceable: true,
          codAvailable: true,
          etaMinDays: 2,
          etaMaxDays: 4,
          shippingFeePaise: 4000,
        },
      });

    await seedOrders();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it("rejects invalid order transitions, creates history + notification + audit on valid transition, and records shipping updates", async () => {
    const adminStaff = await createStaffWithRole({
      name: "Admin Staff",
      email: "admin-test@tokrie.local",
      phone: "9876500001",
      roleKey: "admin",
    });

    const [placedOrder] = await db
      .select()
      .from(orders)
      .where(eq(orders.status, "placed"))
      .limit(1);
    expect(placedOrder).toBeDefined();

    // Invalid jump: placed -> delivered rejected
    await expect(
      transitionAdminOrderStatus(adminStaff.ctx, {
        orderId: placedOrder!.id,
        toStatus: "delivered",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });

    // Missing note on cancellation rejected at validator layer
    const badCancel = transitionAdminOrderStatusSchema.safeParse({
      orderId: placedOrder!.id,
      toStatus: "cancelled",
      note: "   ",
    });
    expect(badCancel.success).toBe(false);

    // Valid transition: placed -> confirmed
    const result = await transitionAdminOrderStatus(adminStaff.ctx, {
      orderId: placedOrder!.id,
      toStatus: "confirmed",
      note: "Verified by admin",
      internalNote: "Ready for packing",
    });
    expect(result.fromStatus).toBe("placed");
    expect(result.toStatus).toBe("confirmed");

    const [updatedOrder] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, placedOrder!.id));
    expect(updatedOrder!.status).toBe("confirmed");

    const hist = await db
      .select()
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, placedOrder!.id));
    const confirmedEntry = hist.find((h) => h.toStatus === "confirmed");
    expect(confirmedEntry).toBeDefined();
    expect(confirmedEntry!.actorUserId).toBe(adminStaff.userId);
    expect(confirmedEntry!.actorType).toBe("staff");
    expect(confirmedEntry!.note).toBe("Verified by admin");
    expect(confirmedEntry!.internalNote).toBe("Ready for packing");

    const notifs = await db
      .select()
      .from(notifications)
      .where(eq(notifications.orderId, placedOrder!.id));
    expect(notifs.some((n) => n.type === "order_confirmed")).toBe(true);

    const audits = await db
      .select()
      .from(adminAuditLogs)
      .where(eq(adminAuditLogs.entityId, placedOrder!.id));
    expect(
      audits.some(
        (a) =>
          a.action === "order.status.transition" &&
          a.actorUserId === adminStaff.userId,
      ),
    ).toBe(true);

    // Shipping card update writes "Shipping details updated" history entry + audit
    await updateAdminOrderShipping(adminStaff.ctx, {
      orderId: placedOrder!.id,
      courierName: "India Post",
      trackingNumber: "TR123456IN",
      trackingUrl: "https://www.indiapost.gov.in/track/TR123456IN",
      expectedDeliveryDate: "2026-12-20",
    });

    const histAfterShipping = await db
      .select()
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, placedOrder!.id));
    expect(
      histAfterShipping.some(
        (h) =>
          h.fromStatus === "confirmed" &&
          h.toStatus === "confirmed" &&
          h.note === "Shipping details updated",
      ),
    ).toBe(true);

    // Notes update
    await updateAdminOrderNotes(adminStaff.ctx, {
      orderId: placedOrder!.id,
      internalNotes: "Fragile jar - double bubble wrap",
      deliveryNotes: "Call before arrival",
    });

    const [notesOrder] = await db
      .select({
        internalNotes: orders.internalNotes,
        deliveryNotes: orders.deliveryNotes,
      })
      .from(orders)
      .where(eq(orders.id, placedOrder!.id));
    expect(notesOrder!.internalNotes).toBe("Fragile jar - double bubble wrap");
    expect(notesOrder!.deliveryNotes).toBe("Call before arrival");

    // Bulk mark packed transitions confirmed -> processing -> packed
    const bulkRes = await bulkMarkOrdersPacked(adminStaff.ctx, {
      orderIds: [placedOrder!.id],
    });
    expect(bulkRes.updatedCount).toBe(1);
    const [packedOrder] = await db
      .select({ status: orders.status })
      .from(orders)
      .where(eq(orders.id, placedOrder!.id));
    expect(packedOrder!.status).toBe("packed");
  });

  it("enforces operations_manager RBAC (can update order status, FORBIDDEN on refund and customers.read)", async () => {
    const opsStaff = await createStaffWithRole({
      name: "Ops Manager",
      email: "ops-test@tokrie.local",
      phone: "9876500002",
      roleKey: "operations_manager",
    });
    const adminStaff = await createStaffWithRole({
      name: "Admin Manager",
      email: "admin-refund@tokrie.local",
      phone: "9876500003",
      roleKey: "admin",
    });

    const [placedOrder] = await db
      .select()
      .from(orders)
      .where(eq(orders.status, "placed"))
      .limit(1);

    // Ops manager CAN update order status
    const transitioned = await transitionAdminOrderStatus(opsStaff.ctx, {
      orderId: placedOrder!.id,
      toStatus: "confirmed",
      note: "Confirmed by operations manager",
    });
    expect(transitioned.toStatus).toBe("confirmed");

    // Ops manager CANNOT read customers
    await expect(listAdminCustomers(opsStaff.ctx, {})).rejects.toMatchObject({
      code: "FORBIDDEN",
    });

    // Ops manager CANNOT issue refunds
    const [cancelledOrder] = await db
      .select()
      .from(orders)
      .where(eq(orders.status, "cancelled"))
      .limit(1);
    await db
      .update(orders)
      .set({ paymentStatus: "paid" })
      .where(eq(orders.id, cancelledOrder!.id));

    await expect(
      refundAdminOrder(opsStaff.ctx, {
        orderId: cancelledOrder!.id,
        amountPaise: 1000,
        reason: "Attempted by ops manager",
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    // Admin CAN issue partial then full manual refund
    const halfAmount = Math.floor(cancelledOrder!.totalPaise / 2);
    const partialRefund = await refundAdminOrder(adminStaff.ctx, {
      orderId: cancelledOrder!.id,
      amountPaise: halfAmount,
      reason: "Partial goodwill refund",
    });
    expect(partialRefund.paymentStatus).toBe("partially_refunded");
    expect(partialRefund.status).toBe("refund_initiated");

    // Over-refund rejected
    await expect(
      refundAdminOrder(adminStaff.ctx, {
        orderId: cancelledOrder!.id,
        amountPaise: cancelledOrder!.totalPaise,
        reason: "Too large",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });

    const remaining = cancelledOrder!.totalPaise - halfAmount;
    const fullRefund = await refundAdminOrder(adminStaff.ctx, {
      orderId: cancelledOrder!.id,
      amountPaise: remaining,
      reason: "Complete remaining refund",
    });
    expect(fullRefund.paymentStatus).toBe("refunded");
    expect(fullRefund.status).toBe("refunded");

    const refundRows = await db
      .select()
      .from(refunds)
      .where(eq(refunds.orderId, cancelledOrder!.id));
    expect(refundRows).toHaveLength(2);
  });

  it("masks customer PII when customers.read_pii is absent, exposes full PII when present, and handles suspend + reset links", async () => {
    // Create a custom role that has customers.read + orders.read WITHOUT customers.read_pii
    const [limitedRole] = await db
      .insert(roles)
      .values({
        key: "support_masked",
        name: "Masked Support",
        isSystem: false,
      })
      .returning();

    const perms = await db
      .select()
      .from(permissionsTable)
      .where(eq(permissionsTable.key, "customers.read"));
    const orderReadPerm = await db
      .select()
      .from(permissionsTable)
      .where(eq(permissionsTable.key, "orders.read"));
    await db.insert(rolePermissions).values([
      { roleId: limitedRole!.id, permissionId: perms[0]!.id },
      { roleId: limitedRole!.id, permissionId: orderReadPerm[0]!.id },
    ]);

    const limitedStaff = await createStaffWithRole({
      name: "Masked Support Agent",
      email: "masked-support@tokrie.local",
      phone: "9876500004",
      roleKey: "support_masked",
    });
    const adminStaff = await createStaffWithRole({
      name: "Full Admin",
      email: "full-admin@tokrie.local",
      phone: "9876500005",
      roleKey: "admin",
    });

    const customer = await signUpAndGetHeaders({
      name: "Priya Kumari",
      email: "priya.kumari@example.com",
      phone: "9876543210",
    });

    await db.insert(userAddresses).values({
      userId: customer.userId,
      label: "Home",
      fullName: "Priya Kumari",
      phone: "9876543210",
      line1: "42 Station Road",
      city: "Ramgarh",
      district: "Ramgarh",
      state: "Jharkhand",
      pincode: "829122",
      isDefault: true,
    });

    // Without customers.read_pii: email/phone/address masked
    const maskedList = await listAdminCustomers(limitedStaff.ctx, {
      q: "Priya",
    });
    expect(maskedList.rows[0]?.email).toBe("pr***@example.com");
    expect(maskedList.rows[0]?.phone).toBe("******3210");

    const maskedDetail = await getAdminCustomerDetail(
      limitedStaff.ctx,
      customer.userId,
    );
    expect(maskedDetail.customer.email).toBe("pr***@example.com");
    expect(maskedDetail.customer.phone).toBe("******3210");
    expect(maskedDetail.addresses[0]?.line1).toBe("***");
    expect(maskedDetail.addresses[0]?.phone).toBe("******3210");

    // Also check order PII masking for operations_manager
    const opsStaff = await createStaffWithRole({
      name: "Ops Check",
      email: "ops-pii@tokrie.local",
      phone: "9876500006",
      roleKey: "operations_manager",
    });
    const [anyOrder] = await db.select().from(orders).limit(1);
    const maskedOrderList = await listAdminOrders(opsStaff.ctx, {});
    const maskedOrderRow = maskedOrderList.rows.find(
      (o) => o.id === anyOrder!.id,
    );
    expect(maskedOrderRow!.contactEmail).toContain("***@");
    expect(maskedOrderRow!.contactPhone).toMatch(/^\*{6}\d{4}$/);

    const maskedOrderDetail = await getAdminOrderDetail(
      opsStaff.ctx,
      anyOrder!.id,
    );
    expect(maskedOrderDetail.order.contactEmail).toContain("***@");
    expect(maskedOrderDetail.order.shippingAddress.line1).toBe("***");

    // With customers.read_pii: full PII returned
    const fullDetail = await getAdminCustomerDetail(
      adminStaff.ctx,
      customer.userId,
    );
    expect(fullDetail.customer.email).toBe("priya.kumari@example.com");
    expect(fullDetail.customer.phone).toBe("9876543210");
    expect(fullDetail.addresses[0]?.line1).toBe("42 Station Road");

    // Suspend revokes sessions + logs audit
    const sessionsBefore = await db
      .select()
      .from(sessionTable)
      .where(eq(sessionTable.userId, customer.userId));
    expect(sessionsBefore.length).toBeGreaterThan(0);

    const suspendRes = await setAdminCustomerStatus(adminStaff.ctx, {
      customerId: customer.userId,
      status: "suspended",
      reason: "Test suspension",
    });
    expect(suspendRes.sessionsRevoked).toBeGreaterThan(0);

    const sessionsAfter = await db
      .select()
      .from(sessionTable)
      .where(eq(sessionTable.userId, customer.userId));
    expect(sessionsAfter).toHaveLength(0);

    await expect(requireUser(customer.headers)).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });

    // Reactivate + Generate password reset link -> works with Better Auth
    await setAdminCustomerStatus(adminStaff.ctx, {
      customerId: customer.userId,
      status: "active",
      reason: "Test reactivation",
    });

    const resetData = await generateAdminCustomerPasswordResetLink(
      adminStaff.ctx,
      { customerId: customer.userId },
    );
    const token = new URL(resetData.resetUrl).searchParams.get("token");
    expect(token).toBeTruthy();

    const resetCall = await auth.handler(
      new Request("http://localhost:3000/api/auth/reset-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          token,
          newPassword: "NewStrongPassword#999",
        }),
      }),
    );
    expect(resetCall.status).toBe(200);

    const [updatedUser] = await db
      .select({ status: userTable.status })
      .from(userTable)
      .where(eq(userTable.id, customer.userId));
    expect(updatedUser!.status).toBe("active");
  });

  it("escapes CSV formula injection cells (=, +, -, @) and logs export audit", async () => {
    expect(toSafeCsvCell("=cmd|'/C calc'!A0")).toBe("'=cmd|'/C calc'!A0");
    expect(toSafeCsvCell("+SUM(1)")).toBe("'+SUM(1)");
    expect(toSafeCsvCell("+SUM(1,2)")).toBe("\"'+SUM(1,2)\"");
    expect(toSafeCsvCell("-2")).toBe("'-2");
    expect(toSafeCsvCell("@evil")).toBe("'@evil");

    const adminStaff = await createStaffWithRole({
      name: "CSV Admin",
      email: "csv-admin@tokrie.local",
      phone: "9876500007",
      roleKey: "admin",
    });
    const opsStaff = await createStaffWithRole({
      name: "CSV Ops",
      email: "csv-ops@tokrie.local",
      phone: "9876500008",
      roleKey: "operations_manager",
    });

    const [targetOrder] = await db.select().from(orders).limit(1);
    await db
      .update(orders)
      .set({
        contactName: "=cmd|'/C calc'!A0",
        courierName: "+SUM(1)",
        trackingNumber: "-2",
        couponCode: "@evil",
      })
      .where(eq(orders.id, targetOrder!.id));

    const res = await exportOrdersRoute(
      new Request(
        `http://localhost:3000/api/admin/orders/export?ids=${targetOrder!.id}`,
        { headers: adminStaff.headers },
      ),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(res.headers.get("content-disposition")).toContain("attachment");

    const csvText = await res.text();
    expect(csvText).toContain("'=cmd|'/C calc'!A0");
    expect(csvText).toContain("'+SUM(1)");
    expect(csvText).toContain("'-2");
    expect(csvText).toContain("'@evil");

    // Ops manager export masks PII
    const opsRes = await exportOrdersRoute(
      new Request(
        `http://localhost:3000/api/admin/orders/export?ids=${targetOrder!.id}`,
        { headers: opsStaff.headers },
      ),
    );
    expect(opsRes.status).toBe(200);
    const opsCsv = await opsRes.text();
    expect(opsCsv).toContain("***@");
    expect(opsCsv).not.toContain(targetOrder!.contactEmail);

    const exportAudits = await db
      .select()
      .from(adminAuditLogs)
      .where(eq(adminAuditLogs.action, "orders.exported"));
    expect(exportAudits.length).toBeGreaterThanOrEqual(2);
  });

  it("supports coupons CRUD and updates product ratingAvg & ratingCount transactionally on review moderation", async () => {
    const adminStaff = await createStaffWithRole({
      name: "Catalog & Sales Admin",
      email: "catalog-admin@tokrie.local",
      phone: "9876500009",
      roleKey: "admin",
    });

    const [cat] = await db.select().from(categories).limit(1);
    const [prod] = await db
      .select()
      .from(products)
      .where(eq(products.slug, "demo-mango-pickle-mustard-oil"))
      .limit(1);
    expect(prod).toBeDefined();

    // Coupons CRUD
    const createdCoupon = await createAdminCoupon(adminStaff.ctx, {
      code: "RAMGARH20",
      description: "20% off category test",
      type: "percentage",
      value: 20,
      minOrderPaise: 20000,
      maxDiscountPaise: 10000,
      startsAt: null,
      endsAt: null,
      usageLimit: 50,
      perCustomerLimit: 1,
      firstOrderOnly: false,
      scope: "categories",
      productIds: [],
      categoryIds: [cat!.id],
      isActive: true,
    });
    expect(createdCoupon.code).toBe("RAMGARH20");

    const updatedCoupon = await updateAdminCoupon(adminStaff.ctx, {
      id: createdCoupon.id,
      code: "RAMGARH25",
      description: "Updated 25% off",
      type: "percentage",
      value: 25,
      minOrderPaise: 15000,
      maxDiscountPaise: 15000,
      startsAt: null,
      endsAt: null,
      usageLimit: 100,
      perCustomerLimit: 2,
      firstOrderOnly: true,
      scope: "all",
      productIds: [],
      categoryIds: [],
      isActive: true,
    });
    expect(updatedCoupon.code).toBe("RAMGARH25");
    expect(updatedCoupon.value).toBe(25);

    await toggleAdminCouponActive(adminStaff.ctx, {
      id: createdCoupon.id,
      isActive: false,
    });
    await deleteAdminCoupon(adminStaff.ctx, { id: createdCoupon.id });

    // Review moderation updates product ratingAvg & ratingCount transactionally
    const cust1 = await signUpAndGetHeaders({
      name: "Reviewer One",
      email: "rev1@tokrie.local",
      phone: "9876500010",
    });
    const cust2 = await signUpAndGetHeaders({
      name: "Reviewer Two",
      email: "rev2@tokrie.local",
      phone: "9876500011",
    });

    const [rev1] = await db
      .insert(reviews)
      .values({
        productId: prod!.id,
        userId: cust1.userId,
        rating: 5,
        title: "Authentic mustard oil taste",
        body: "Loved the pickle aroma and packaging quality.",
        status: "pending",
      })
      .returning();

    const [rev2] = await db
      .insert(reviews)
      .values({
        productId: prod!.id,
        userId: cust2.userId,
        rating: 4,
        title: "Fresh and spicy",
        body: "Good quantity and quick local delivery in Ramgarh.",
        status: "pending",
      })
      .returning();

    const queue = await listAdminReviews(adminStaff.ctx, { status: "pending" });
    expect(queue.rows.length).toBeGreaterThanOrEqual(2);

    const mod1 = await moderateAdminReview(adminStaff.ctx, {
      reviewId: rev1!.id,
      decision: "approved",
      note: "Verified helpful review",
    });
    expect(mod1.ratingCount).toBe(1);
    expect(mod1.ratingAvg).toBe("5.0");

    const mod2 = await moderateAdminReview(adminStaff.ctx, {
      reviewId: rev2!.id,
      decision: "approved",
    });
    expect(mod2.ratingCount).toBe(2);
    expect(mod2.ratingAvg).toBe("4.5");

    const [prodAfterApprove] = await db
      .select({
        ratingAvg: products.ratingAvg,
        ratingCount: products.ratingCount,
      })
      .from(products)
      .where(eq(products.id, prod!.id));
    expect(prodAfterApprove!.ratingCount).toBe(2);
    expect(prodAfterApprove!.ratingAvg).toBe("4.5");

    // Rejecting rev2 recomputes product rating back to 5.0 (count 1)
    const modReject = await moderateAdminReview(adminStaff.ctx, {
      reviewId: rev2!.id,
      decision: "rejected",
      note: "Duplicate phrasing",
    });
    expect(modReject.ratingCount).toBe(1);
    expect(modReject.ratingAvg).toBe("5.0");

    const revAudits = await db
      .select()
      .from(adminAuditLogs)
      .where(eq(adminAuditLogs.entityId, rev1!.id));
    expect(revAudits.some((a) => a.action === "review.approved")).toBe(true);
  });
});

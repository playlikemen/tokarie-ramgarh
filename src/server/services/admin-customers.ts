import "server-only";
import { randomBytes } from "node:crypto";
import {
  and,
  asc,
  desc,
  eq,
  ilike,
  isNull,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { env } from "@/env";
import type { StaffContext } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import {
  session as sessionTable,
  user as userTable,
  userAddresses,
  verification,
} from "@/server/db/schema/auth";
import { orders } from "@/server/db/schema/orders";
import { staffMembers } from "@/server/db/schema/rbac";
import { AppError } from "@/server/errors";
import { assertCan, can } from "@/server/rbac/can";
import {
  maskEmail,
  maskPhone,
} from "@/server/services/admin-orders";
import { audit } from "@/server/services/audit";
import {
  adminCustomerListQuerySchema,
  type AdminCustomerListQuery,
  type GenerateCustomerResetLinkInput,
  type SetCustomerStatusInput,
} from "@/server/validators/admin-customers";

export interface AdminCustomerListRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: "active" | "suspended";
  orderCount: number;
  totalSpendPaise: number;
  lastOrderAt: Date | null;
  createdAt: Date;
}

export async function listAdminCustomers(
  ctx: StaffContext,
  rawQuery: Partial<AdminCustomerListQuery>,
) {
  assertCan(ctx, "customers.read");
  const canReadPii = can(ctx, "customers.read_pii");
  const query = adminCustomerListQuerySchema.parse(rawQuery);

  const conditions: SQL[] = [isNull(staffMembers.userId)];

  if (query.status && query.status !== "all") {
    conditions.push(eq(userTable.status, query.status));
  }

  if (query.q && query.q.length > 0) {
    const pattern = `%${query.q}%`;
    if (canReadPii) {
      const searchCond = or(
        ilike(userTable.name, pattern),
        ilike(userTable.email, pattern),
        ilike(userTable.phone, pattern),
      );
      if (searchCond) conditions.push(searchCond);
    } else {
      conditions.push(ilike(userTable.name, pattern));
    }
  }

  const where = and(...conditions);

  const [countRow] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(userTable)
    .leftJoin(staffMembers, eq(staffMembers.userId, userTable.id))
    .where(where);

  const total = countRow?.total ?? 0;
  const offset = (query.page - 1) * query.pageSize;

  const orderCountExpr = sql<number>`coalesce(count(${orders.id}) filter (where ${orders.status} <> 'cancelled'), 0)::int`;
  const totalSpendExpr = sql<number>`coalesce(sum(${orders.totalPaise}) filter (where ${orders.status} <> 'cancelled'), 0)::int`;
  const lastOrderAtExpr = sql<Date | null>`max(${orders.placedAt})`;

  const dir = query.sortDir === "asc" ? asc : desc;
  const orderByClause = (() => {
    switch (query.sort) {
      case "name":
        return dir(userTable.name);
      case "orderCount":
        return dir(orderCountExpr);
      case "totalSpendPaise":
        return dir(totalSpendExpr);
      case "lastOrderAt":
        return query.sortDir === "asc"
          ? sql`${lastOrderAtExpr} asc nulls last`
          : sql`${lastOrderAtExpr} desc nulls last`;
      case "createdAt":
      default:
        return dir(userTable.createdAt);
    }
  })();

  const rows = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      phone: userTable.phone,
      status: userTable.status,
      createdAt: userTable.createdAt,
      orderCount: orderCountExpr,
      totalSpendPaise: totalSpendExpr,
      lastOrderAt: lastOrderAtExpr,
    })
    .from(userTable)
    .leftJoin(staffMembers, eq(staffMembers.userId, userTable.id))
    .leftJoin(orders, eq(orders.userId, userTable.id))
    .where(where)
    .groupBy(userTable.id)
    .orderBy(orderByClause, desc(userTable.createdAt))
    .limit(query.pageSize)
    .offset(offset);

  const mapped: AdminCustomerListRow[] = rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: canReadPii ? row.email : maskEmail(row.email),
    phone: row.phone ? (canReadPii ? row.phone : maskPhone(row.phone)) : null,
    status: row.status,
    orderCount: row.orderCount,
    totalSpendPaise: row.totalSpendPaise,
    lastOrderAt: row.lastOrderAt ? new Date(row.lastOrderAt) : null,
    createdAt: row.createdAt,
  }));

  return {
    rows: mapped,
    total,
    page: query.page,
    pageSize: query.pageSize,
    canReadPii,
    canManageStatus: can(ctx, "customers.manage_status"),
  };
}

export async function getAdminCustomerDetail(
  ctx: StaffContext,
  customerId: string,
) {
  assertCan(ctx, "customers.read");
  const canReadPii = can(ctx, "customers.read_pii");

  const [customer] = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      emailVerified: userTable.emailVerified,
      phone: userTable.phone,
      status: userTable.status,
      createdAt: userTable.createdAt,
      staffUserId: staffMembers.userId,
    })
    .from(userTable)
    .leftJoin(staffMembers, eq(staffMembers.userId, userTable.id))
    .where(eq(userTable.id, customerId))
    .limit(1);

  if (!customer) {
    throw AppError.notFound("Customer not found.");
  }

  const addressRows = await db
    .select()
    .from(userAddresses)
    .where(eq(userAddresses.userId, customer.id))
    .orderBy(desc(userAddresses.isDefault), desc(userAddresses.createdAt));

  const orderRows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      paymentMethod: orders.paymentMethod,
      paymentStatus: orders.paymentStatus,
      totalPaise: orders.totalPaise,
      placedAt: orders.placedAt,
    })
    .from(orders)
    .where(eq(orders.userId, customer.id))
    .orderBy(desc(orders.placedAt))
    .limit(100);

  const nonCancelledOrders = orderRows.filter((o) => o.status !== "cancelled");
  const totalSpendPaise = nonCancelledOrders.reduce(
    (sum, o) => sum + o.totalPaise,
    0,
  );

  return {
    customer: {
      id: customer.id,
      name: customer.name,
      email: canReadPii ? customer.email : maskEmail(customer.email),
      emailVerified: customer.emailVerified,
      phone: customer.phone
        ? canReadPii
          ? customer.phone
          : maskPhone(customer.phone)
        : null,
      status: customer.status,
      createdAt: customer.createdAt,
      isStaff: Boolean(customer.staffUserId),
    },
    stats: {
      orderCount: nonCancelledOrders.length,
      totalOrderCount: orderRows.length,
      totalSpendPaise,
      lastOrderAt: orderRows[0]?.placedAt ?? null,
    },
    addresses: addressRows.map((addr) => ({
      id: addr.id,
      label: addr.label,
      fullName: addr.fullName,
      phone: canReadPii ? addr.phone : maskPhone(addr.phone),
      line1: canReadPii ? addr.line1 : "***",
      line2: canReadPii ? addr.line2 : addr.line2 ? "***" : null,
      landmark: canReadPii ? addr.landmark : addr.landmark ? "***" : null,
      city: addr.city,
      district: addr.district,
      state: addr.state,
      pincode: addr.pincode,
      isDefault: addr.isDefault,
    })),
    orders: orderRows,
    permissions: {
      canReadPii,
      canManageStatus:
        can(ctx, "customers.manage_status") && !customer.staffUserId,
      canReadOrders: can(ctx, "orders.read"),
    },
  };
}

export async function setAdminCustomerStatus(
  ctx: StaffContext,
  input: SetCustomerStatusInput,
) {
  assertCan(ctx, "customers.manage_status");

  if (input.customerId === ctx.user.id) {
    throw AppError.forbidden("You cannot change your own account status.");
  }

  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({
        id: userTable.id,
        status: userTable.status,
        staffUserId: staffMembers.userId,
      })
      .from(userTable)
      .leftJoin(staffMembers, eq(staffMembers.userId, userTable.id))
      .where(eq(userTable.id, input.customerId))
      .for("update", { of: userTable })
      .limit(1);

    if (!target) {
      throw AppError.notFound("Customer not found.");
    }

    if (target.staffUserId) {
      throw AppError.forbidden(
        "Staff accounts cannot be suspended or reactivated from customer management.",
      );
    }

    if (target.status === input.status) {
      return {
        customerId: target.id,
        status: target.status,
        sessionsRevoked: 0,
      };
    }

    const now = new Date();
    await tx
      .update(userTable)
      .set({ status: input.status, updatedAt: now })
      .where(eq(userTable.id, target.id));

    let sessionsRevoked = 0;
    if (input.status === "suspended") {
      const deleted = await tx
        .delete(sessionTable)
        .where(eq(sessionTable.userId, target.id))
        .returning({ id: sessionTable.id });
      sessionsRevoked = deleted.length;
    }

    await audit(tx, ctx, {
      action:
        input.status === "suspended"
          ? "customer.suspended"
          : "customer.reactivated",
      entityType: "user",
      entityId: target.id,
      before: { status: target.status },
      after: {
        status: input.status,
        sessionsRevoked,
        reason: input.reason ?? null,
      },
    });

    return {
      customerId: target.id,
      status: input.status,
      sessionsRevoked,
    };
  });
}

export async function generateAdminCustomerPasswordResetLink(
  ctx: StaffContext,
  input: GenerateCustomerResetLinkInput,
) {
  assertCan(ctx, "customers.manage_status");

  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({
        id: userTable.id,
        staffUserId: staffMembers.userId,
      })
      .from(userTable)
      .leftJoin(staffMembers, eq(staffMembers.userId, userTable.id))
      .where(eq(userTable.id, input.customerId))
      .limit(1);

    if (!target) {
      throw AppError.notFound("Customer not found.");
    }

    if (target.staffUserId) {
      throw AppError.forbidden(
        "Staff password resets must be handled through staff administration.",
      );
    }

    const token = randomBytes(24).toString("base64url");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await tx.insert(verification).values({
      identifier: `reset-password:${token}`,
      value: target.id,
      expiresAt,
    });

    await audit(tx, ctx, {
      action: "customer.password_reset_link.generated",
      entityType: "user",
      entityId: target.id,
      after: {
        expiresAt: expiresAt.toISOString(),
      },
    });

    const baseUrl = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
    return {
      customerId: target.id,
      resetUrl: `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`,
      expiresAt: expiresAt.toISOString(),
    };
  });
}

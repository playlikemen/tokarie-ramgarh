import "server-only";
import { and, asc, desc, eq, gte, ilike, lte, sql, type SQL } from "drizzle-orm";
import { db } from "@/server/db/client";
import { adminAuditLogs } from "@/server/db/schema/audit";
import { user } from "@/server/db/schema/auth";

export interface AdminAuditLogRow {
  id: string;
  actorUserId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  createdAt: Date;
}

export interface ListAdminAuditLogsParams {
  actorUserId?: string;
  action?: string;
  entityType?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}

function parseIstDateStart(dateStr?: string): Date | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const d = new Date(`${dateStr}T00:00:00+05:30`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function parseIstDateEnd(dateStr?: string): Date | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const d = new Date(`${dateStr}T23:59:59.999+05:30`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function listAdminAuditLogs(
  params: ListAdminAuditLogsParams = {},
) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 20));
  const offset = (page - 1) * pageSize;

  const conditions: SQL[] = [];
  if (
    params.actorUserId &&
    params.actorUserId !== "all" &&
    /^[0-9a-f-]{36}$/i.test(params.actorUserId)
  ) {
    conditions.push(eq(adminAuditLogs.actorUserId, params.actorUserId));
  }
  if (params.action && params.action.trim() !== "") {
    conditions.push(ilike(adminAuditLogs.action, `%${params.action.trim()}%`));
  }
  if (params.entityType && params.entityType !== "all") {
    conditions.push(eq(adminAuditLogs.entityType, params.entityType));
  }
  const fromDate = parseIstDateStart(params.from);
  if (fromDate) {
    conditions.push(gte(adminAuditLogs.createdAt, fromDate));
  }
  const toDate = parseIstDateEnd(params.to);
  if (toDate) {
    conditions.push(lte(adminAuditLogs.createdAt, toDate));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [countRows, rows, actorOpts, entityOpts] = await Promise.all([
    db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(adminAuditLogs)
      .where(whereClause),
    db
      .select({
        id: adminAuditLogs.id,
        actorUserId: adminAuditLogs.actorUserId,
        actorName: user.name,
        actorEmail: user.email,
        action: adminAuditLogs.action,
        entityType: adminAuditLogs.entityType,
        entityId: adminAuditLogs.entityId,
        before: adminAuditLogs.before,
        after: adminAuditLogs.after,
        createdAt: adminAuditLogs.createdAt,
      })
      .from(adminAuditLogs)
      .leftJoin(user, eq(adminAuditLogs.actorUserId, user.id))
      .where(whereClause)
      .orderBy(desc(adminAuditLogs.createdAt))
      .limit(pageSize)
      .offset(offset),
    db
      .selectDistinct({
        id: user.id,
        name: user.name,
      })
      .from(adminAuditLogs)
      .innerJoin(user, eq(adminAuditLogs.actorUserId, user.id))
      .orderBy(asc(user.name)),
    db
      .selectDistinct({
        entityType: adminAuditLogs.entityType,
      })
      .from(adminAuditLogs)
      .orderBy(asc(adminAuditLogs.entityType)),
  ]);

  return {
    rows: rows satisfies AdminAuditLogRow[],
    total: countRows[0]?.cnt ?? 0,
    page,
    pageSize,
    filterOptions: {
      actors: actorOpts,
      entityTypes: entityOpts.map((e) => e.entityType),
    },
  };
}

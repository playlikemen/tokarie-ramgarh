import "server-only";
import type { DbOrTx } from "@/server/db/client";
import { adminAuditLogs } from "@/server/db/schema/audit";
import { redactValue } from "@/server/log";

export interface AuditActorContext {
  user?: { id: string } | null;
  ipHash?: string | null;
  userAgent?: string | null;
}

export interface AuditEntry {
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

/**
 * Appends a redacted audit log row inside the caller's transaction.
 */
export async function audit(
  tx: DbOrTx,
  ctx: AuditActorContext,
  entry: AuditEntry,
): Promise<void> {
  const sanitizedBefore = entry.before
    ? (redactValue(entry.before) as Record<string, unknown>)
    : null;
  const sanitizedAfter = entry.after
    ? (redactValue(entry.after) as Record<string, unknown>)
    : null;

  await tx.insert(adminAuditLogs).values({
    actorUserId: ctx.user?.id ?? null,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    before: sanitizedBefore,
    after: sanitizedAfter,
    ipHash: ctx.ipHash ?? null,
    userAgent: ctx.userAgent ?? null,
  });
}

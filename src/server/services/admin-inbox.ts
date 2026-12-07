import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import type { StaffContext } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { newsletterSubscribers } from "@/server/db/schema/content";
import { notifications } from "@/server/db/schema/notifications";
import { AppError } from "@/server/errors";
import { assertCan } from "@/server/rbac/can";
import { audit } from "@/server/services/audit";
import type {
  MarkInquiryReadInput,
  ToggleSubscriberStatusInput,
} from "@/server/validators/admin-inbox";

export interface AdminInboxInquiryRow {
  id: string;
  type: typeof notifications.$inferSelect.type;
  title: string;
  body: string;
  href: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export interface AdminSubscriberRow {
  id: string;
  email: string;
  createdAt: Date;
  unsubscribedAt: Date | null;
}

export interface AdminInboxOverview {
  inquiries: AdminInboxInquiryRow[];
  unreadInquiriesCount: number;
  subscribers: AdminSubscriberRow[];
  activeSubscribersCount: number;
  unsubscribedCount: number;
}

export async function getAdminInboxOverview(
  ctx: StaffContext,
): Promise<AdminInboxOverview> {
  assertCan(ctx, "content.write");

  const [inquiries, subscriberRows] = await Promise.all([
    db
      .select({
        id: notifications.id,
        type: notifications.type,
        title: notifications.title,
        body: notifications.body,
        href: notifications.href,
        readAt: notifications.readAt,
        createdAt: notifications.createdAt,
      })
      .from(notifications)
      .where(eq(notifications.userId, ctx.user.id))
      .orderBy(desc(notifications.createdAt))
      .limit(150),

    db
      .select({
        id: newsletterSubscribers.id,
        email: newsletterSubscribers.email,
        createdAt: newsletterSubscribers.createdAt,
        unsubscribedAt: newsletterSubscribers.unsubscribedAt,
      })
      .from(newsletterSubscribers)
      .orderBy(desc(newsletterSubscribers.createdAt))
      .limit(500),
  ]);

  let unreadInquiriesCount = 0;
  for (const row of inquiries) {
    if (!row.readAt) unreadInquiriesCount += 1;
  }

  let activeSubscribersCount = 0;
  let unsubscribedCount = 0;
  for (const sub of subscriberRows) {
    if (sub.unsubscribedAt) unsubscribedCount += 1;
    else activeSubscribersCount += 1;
  }

  return {
    inquiries,
    unreadInquiriesCount,
    subscribers: subscriberRows,
    activeSubscribersCount,
    unsubscribedCount,
  };
}

export async function markAdminInquiryRead(
  ctx: StaffContext,
  input: MarkInquiryReadInput,
): Promise<{ id: string; readAt: Date }> {
  assertCan(ctx, "content.write");

  const now = new Date();
  const [updated] = await db
    .update(notifications)
    .set({ readAt: now })
    .where(
      and(
        eq(notifications.id, input.id),
        eq(notifications.userId, ctx.user.id),
      ),
    )
    .returning({ id: notifications.id, readAt: notifications.readAt });

  if (!updated) {
    throw AppError.notFound("Notification or inquiry was not found.");
  }

  return { id: updated.id, readAt: updated.readAt ?? now };
}

export async function markAllAdminInquiriesRead(
  ctx: StaffContext,
): Promise<{ updatedCount: number }> {
  assertCan(ctx, "content.write");

  const updated = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.userId, ctx.user.id),
        isNull(notifications.readAt),
      ),
    )
    .returning({ id: notifications.id });

  return { updatedCount: updated.length };
}

export async function toggleNewsletterSubscriberStatus(
  ctx: StaffContext,
  input: ToggleSubscriberStatusInput,
): Promise<AdminSubscriberRow> {
  assertCan(ctx, "content.write");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        id: newsletterSubscribers.id,
        email: newsletterSubscribers.email,
        createdAt: newsletterSubscribers.createdAt,
        unsubscribedAt: newsletterSubscribers.unsubscribedAt,
      })
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.id, input.id))
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Newsletter subscriber was not found.");
    }

    const nextUnsubscribedAt = input.subscribed ? null : new Date();
    const [updated] = await tx
      .update(newsletterSubscribers)
      .set({ unsubscribedAt: nextUnsubscribedAt })
      .where(eq(newsletterSubscribers.id, existing.id))
      .returning({
        id: newsletterSubscribers.id,
        email: newsletterSubscribers.email,
        createdAt: newsletterSubscribers.createdAt,
        unsubscribedAt: newsletterSubscribers.unsubscribedAt,
      });

    await audit(tx, ctx, {
      action: input.subscribed
        ? "newsletter_subscriber.reactivate"
        : "newsletter_subscriber.unsubscribe",
      entityType: "newsletter_subscriber",
      entityId: existing.id,
      before: { unsubscribedAt: existing.unsubscribedAt },
      after: { unsubscribedAt: nextUnsubscribedAt },
    });

    if (!updated) {
      throw AppError.notFound("Newsletter subscriber update failed.");
    }

    return updated;
  });
}

export async function countStaffUnreadInbox(userId: string): Promise<number> {
  const [row] = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(notifications)
    .where(
      and(eq(notifications.userId, userId), isNull(notifications.readAt)),
    );
  return row?.cnt ?? 0;
}

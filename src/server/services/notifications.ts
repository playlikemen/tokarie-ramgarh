import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { env } from "@/env";
import { db } from "@/server/db/client";
import { user as userTable } from "@/server/db/schema/auth";
import {
  notificationDeliveries,
  notifications,
} from "@/server/db/schema/notifications";
import {
  defaultEmailProvider,
  type EmailProvider,
  renderBrandedEmailHtml,
} from "@/server/notifications/email";
import {
  defaultSmsProvider,
  defaultWhatsappProvider,
} from "@/server/notifications/messaging";

export interface UserNotificationItem {
  id: string;
  type: (typeof notifications.$inferSelect)["type"];
  title: string;
  body: string;
  href: string | null;
  orderId: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export async function getUnreadNotificationCount(
  userId: string,
): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));

  return row?.count ?? 0;
}

export async function listUserNotifications(
  userId: string,
  limit = 40,
): Promise<UserNotificationItem[]> {
  return db
    .select({
      id: notifications.id,
      type: notifications.type,
      title: notifications.title,
      body: notifications.body,
      href: notifications.href,
      orderId: notifications.orderId,
      readAt: notifications.readAt,
      createdAt: notifications.createdAt,
    })
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function markNotificationRead(
  userId: string,
  notificationId: string,
): Promise<void> {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.id, notificationId),
        eq(notifications.userId, userId),
        isNull(notifications.readAt),
      ),
    );
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
}

export async function createAccountCreatedNotification(userId: string): Promise<void> {
  const [notif] = await db
    .insert(notifications)
    .values({
      userId,
      type: "account_created",
      title: "Welcome to Ramgarh की Tokrie",
      body: "Your customer account is ready. Browse local Ramgarh crafts, foods, and harvest essentials.",
      href: "/shop",
    })
    .returning({ id: notifications.id });

  if (!notif) return;

  await db.insert(notificationDeliveries).values({
    notificationId: notif.id,
    channel: "in_app",
    status: "sent",
  });

  await dispatchNotificationById(notif.id);
}

export async function dispatchNotificationById(
  notificationId: string,
  emailProvider: EmailProvider = defaultEmailProvider,
): Promise<{
  emailStatus: "sent" | "skipped" | "failed";
  smsStatus: "sent" | "skipped" | "failed";
  whatsappStatus: "sent" | "skipped" | "failed";
}> {
  const [row] = await db
    .select({
      id: notifications.id,
      type: notifications.type,
      title: notifications.title,
      body: notifications.body,
      href: notifications.href,
      userEmail: userTable.email,
      userName: userTable.name,
      userPhone: userTable.phone,
    })
    .from(notifications)
    .innerJoin(userTable, eq(notifications.userId, userTable.id))
    .where(eq(notifications.id, notificationId))
    .limit(1);

  if (!row) {
    return {
      emailStatus: "skipped",
      smsStatus: "skipped",
      whatsappStatus: "skipped",
    };
  }

  const ctaUrl = row.href
    ? `${env.NEXT_PUBLIC_APP_URL}${row.href}`
    : `${env.NEXT_PUBLIC_APP_URL}/account`;

  const html = renderBrandedEmailHtml({
    title: row.title,
    greeting: `Hello ${row.userName},`,
    body: row.body,
    ctaLabel: row.href ? "View Details" : "Open Your Account",
    ctaUrl,
  });

  const emailRes = await emailProvider.send({
    to: row.userEmail,
    subject: `${row.title} · Ramgarh की Tokrie`,
    html,
    text: `${row.title}\n\nHello ${row.userName},\n${row.body}\n\n${ctaUrl}`,
  });

  // Record honest SMS / WhatsApp delivery rows when phone exists or as skipped
  const smsRes = await defaultSmsProvider.send({
    toPhone: row.userPhone ?? "",
    body: `${row.title}: ${row.body}`,
  });
  const waRes = await defaultWhatsappProvider.send({
    toPhone: row.userPhone ?? "",
    body: `${row.title}: ${row.body}`,
  });

  await db.insert(notificationDeliveries).values([
    {
      notificationId: row.id,
      channel: "email",
      status: emailRes.status,
      providerMessageId: emailRes.providerMessageId ?? null,
      error: emailRes.error ?? null,
    },
    {
      notificationId: row.id,
      channel: "sms",
      status: smsRes.status,
      providerMessageId: smsRes.providerMessageId ?? null,
      error: smsRes.error ?? null,
    },
    {
      notificationId: row.id,
      channel: "whatsapp",
      status: waRes.status,
      providerMessageId: waRes.providerMessageId ?? null,
      error: waRes.error ?? null,
    },
  ]);

  return {
    emailStatus: emailRes.status,
    smsStatus: smsRes.status,
    whatsappStatus: waRes.status,
  };
}

/**
 * Dispatches external channel deliveries (email/SMS/WhatsApp) for recent notifications lacking an email delivery row.
 * Each dispatch costs ~3 subrequests on Workers, so request paths pass a small limit.
 */
export async function dispatchPendingNotifications(
  limit = 2,
  emailProvider: EmailProvider = defaultEmailProvider,
): Promise<number> {
  const res = await db.execute<{ id: string }>(sql`
    SELECT n.id
    FROM notifications n
    WHERE NOT EXISTS (
      SELECT 1 FROM notification_deliveries d
      WHERE d.notification_id = n.id AND d.channel = 'email'
    )
    ORDER BY n.created_at DESC
    LIMIT ${limit}
  `);
  // postgres-js returns a row array; neon-http returns { rows }.
  const pendingRows: Array<{ id: string }> = Array.isArray(res)
    ? res
    : (res as unknown as { rows: Array<{ id: string }> }).rows;

  let count = 0;
  for (const r of pendingRows) {
    await dispatchNotificationById(r.id, emailProvider);
    count += 1;
  }
  return count;
}

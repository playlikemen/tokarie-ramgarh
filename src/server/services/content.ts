import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/server/db/client";
import { features } from "@/server/config";
import { contentPages } from "@/server/db/schema/content";
import {
  notificationDeliveries,
  notifications,
} from "@/server/db/schema/notifications";
import { staffMembers } from "@/server/db/schema/rbac";
import { hashIp, log } from "@/server/log";
import type { ContactFormInput } from "@/server/validators/contact";
import { getStoreSettings } from "./settings";

export interface ContentPageData {
  slug: string;
  title: string;
  body: string;
  seoTitle: string | null;
  seoDescription: string | null;
  updatedAt: Date;
}

export async function getContentPageBySlug(
  slug: string,
): Promise<ContentPageData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("content", `content:${slug}`);

  const [page] = await db
    .select({
      slug: contentPages.slug,
      title: contentPages.title,
      body: contentPages.body,
      seoTitle: contentPages.seoTitle,
      seoDescription: contentPages.seoDescription,
      updatedAt: contentPages.updatedAt,
    })
    .from(contentPages)
    .where(eq(contentPages.slug, slug))
    .limit(1);

  return page ?? null;
}

export async function submitContactMessage(
  input: ContactFormInput,
  ip: string | null | undefined,
): Promise<{ deliveredInApp: boolean; emailConfigured: boolean }> {
  // Honeypot field check: discard spam silently without touching DB
  if (input.website && input.website.trim().length > 0) {
    return { deliveredInApp: false, emailConfigured: false };
  }

  const activeStaff = await db
    .select({ userId: staffMembers.userId })
    .from(staffMembers)
    .where(eq(staffMembers.isActive, true));

  const title = `Contact message: ${input.subject}`;
  const body = `From ${input.name} (${input.email}${input.phone ? `, ${input.phone}` : ""}): ${input.message}`;

  if (activeStaff.length > 0) {
    const insertedNotifs = await db
      .insert(notifications)
      .values(
        activeStaff.map((staff) => ({
          userId: staff.userId,
          type: "system" as const,
          title,
          body,
          href: "/admin/inbox",
        })),
      )
      .returning({ id: notifications.id });

    if (insertedNotifs.length > 0) {
      await db.insert(notificationDeliveries).values(
        insertedNotifs.map((n) => ({
          notificationId: n.id,
          channel: "in_app" as const,
          status: "sent" as const,
        })),
      );
    }
  }

  const store = await getStoreSettings();
  const emailConfigured = features.email && Boolean(store.supportEmail);

  log.info("contact.submitted", {
    staffNotified: activeStaff.length,
    emailConfigured,
    ipHash: hashIp(ip),
  });

  return {
    deliveredInApp: activeStaff.length > 0,
    emailConfigured,
  };
}

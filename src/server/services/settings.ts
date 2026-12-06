import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/server/db/client";
import { storeSettings } from "@/server/db/schema/content";
import {
  type AnnouncementSettingsValue,
  type DeliverySettingsValue,
  type HomepageSettingsValue,
  type SocialSettingsValue,
  type StoreSettingsValue,
  announcementSettingsValueSchema,
  deliverySettingsValueSchema,
  homepageSettingsValueSchema,
  socialSettingsValueSchema,
  storeSettingsValueSchema,
} from "@/server/validators/settings";

async function readSettingRow(key: string): Promise<unknown> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings", `settings:${key}`);

  const [row] = await db
    .select({ value: storeSettings.value })
    .from(storeSettings)
    .where(eq(storeSettings.key, key))
    .limit(1);

  return row?.value ?? {};
}

export async function getStoreSettings(): Promise<StoreSettingsValue> {
  const raw = await readSettingRow("store");
  const parsed = storeSettingsValueSchema.safeParse(raw);
  return parsed.success ? parsed.data : storeSettingsValueSchema.parse({});
}

export async function getAnnouncementSettings(): Promise<AnnouncementSettingsValue> {
  const raw = await readSettingRow("announcement");
  const parsed = announcementSettingsValueSchema.safeParse(raw);
  return parsed.success
    ? parsed.data
    : announcementSettingsValueSchema.parse({});
}

export async function getHomepageSettings(): Promise<HomepageSettingsValue> {
  const raw = await readSettingRow("homepage");
  const parsed = homepageSettingsValueSchema.safeParse(raw);
  return parsed.success
    ? parsed.data
    : homepageSettingsValueSchema.parse({ hero: {} });
}

export async function getDeliverySettings(): Promise<DeliverySettingsValue> {
  const raw = await readSettingRow("delivery");
  const parsed = deliverySettingsValueSchema.safeParse(raw);
  return parsed.success ? parsed.data : deliverySettingsValueSchema.parse({});
}

export async function getSocialSettings(): Promise<SocialSettingsValue> {
  const raw = await readSettingRow("social");
  const parsed = socialSettingsValueSchema.safeParse(raw);
  return parsed.success ? parsed.data : socialSettingsValueSchema.parse({});
}

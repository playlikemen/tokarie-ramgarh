import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, type DbOrTx } from "@/server/db/client";
import { storeSettings } from "@/server/db/schema/content";
import {
  type AnnouncementSettingsValue,
  type BannerSettingsValue,
  type DeliverySettingsValue,
  type HomepageSettingsValue,
  type SocialSettingsValue,
  type StoreSettingsValue,
  announcementSettingsValueSchema,
  bannerSettingsValueSchema,
  deliverySettingsValueSchema,
  homepageSettingsValueSchema,
  socialSettingsValueSchema,
  storeSettingsValueSchema,
} from "@/server/validators/settings";

async function readAllSettingRows(): Promise<Record<string, unknown>> {
  "use cache";
  cacheLife("hours");
  cacheTag(
    "settings",
    "settings:store",
    "settings:social",
    "settings:delivery",
    "settings:homepage",
    "settings:announcement",
    "settings:banners",
  );

  const rows = await db
    .select({ key: storeSettings.key, value: storeSettings.value })
    .from(storeSettings);

  const out: Record<string, unknown> = {};
  for (const row of rows) {
    out[row.key] = row.value;
  }
  return out;
}

async function readSettingRow(key: string): Promise<unknown> {
  const rows = await readAllSettingRows();
  return rows[key] ?? {};
}

async function readSettingRowDirect(
  dbOrTx: DbOrTx,
  key: string,
): Promise<unknown> {
  const [row] = await dbOrTx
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

export async function getDeliverySettings(
  dbOrTx?: DbOrTx,
): Promise<DeliverySettingsValue> {
  const raw = dbOrTx
    ? await readSettingRowDirect(dbOrTx, "delivery")
    : await readSettingRow("delivery");
  const parsed = deliverySettingsValueSchema.safeParse(raw);
  return parsed.success ? parsed.data : deliverySettingsValueSchema.parse({});
}

export async function getSocialSettings(): Promise<SocialSettingsValue> {
  const raw = await readSettingRow("social");
  const parsed = socialSettingsValueSchema.safeParse(raw);
  return parsed.success ? parsed.data : socialSettingsValueSchema.parse({});
}

export async function getBannerSettings(): Promise<BannerSettingsValue> {
  const raw = await readSettingRow("banners");
  const parsed = bannerSettingsValueSchema.safeParse(raw);
  return parsed.success ? parsed.data : bannerSettingsValueSchema.parse({});
}

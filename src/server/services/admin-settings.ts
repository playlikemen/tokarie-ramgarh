import "server-only";
import { eq } from "drizzle-orm";
import type { StaffContext } from "@/server/auth/guards";
import { features } from "@/server/config";
import { db, type DbOrTx } from "@/server/db/client";
import { storeSettings } from "@/server/db/schema/content";
import { assertCan } from "@/server/rbac/can";
import { audit } from "@/server/services/audit";
import {
  type DeliverySettingsValue,
  type SocialSettingsValue,
  type StoreSettingsValue,
  deliverySettingsValueSchema,
  socialSettingsValueSchema,
  storeSettingsValueSchema,
} from "@/server/validators/settings";

export interface IntegrationStatusItem {
  key: keyof typeof features;
  label: string;
  configured: boolean;
  description: string;
  envHint: string;
}

/**
 * Returns strictly boolean configuration status derived from server feature flags.
 * Never exposes secret values or environment credentials.
 */
export function getIntegrationStatuses(): IntegrationStatusItem[] {
  return [
    {
      key: "onlinePayments",
      label: "Razorpay Online Payments",
      configured: features.onlinePayments,
      description:
        "Enables UPI, cards, and netbanking checkout alongside Razorpay webhooks.",
      envHint:
        "RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, NEXT_PUBLIC_RAZORPAY_KEY_ID",
    },
    {
      key: "email",
      label: "Transactional Email (Resend)",
      configured: features.email,
      description:
        "Sends order confirmation, status updates, and password reset emails.",
      envHint: "RESEND_API_KEY, EMAIL_FROM",
    },
    {
      key: "blobStorage",
      label: "Image Storage (Vercel Blob)",
      configured: features.blobStorage,
      description:
        "Stores uploaded product, seller, and banner media in cloud object storage.",
      envHint: "BLOB_READ_WRITE_TOKEN",
    },
    {
      key: "distributedRateLimit",
      label: "Distributed Rate Limiting (Upstash Redis)",
      configured: features.distributedRateLimit,
      description:
        "Protects login, checkout, and submission endpoints across edge/serverless workers.",
      envHint: "UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN",
    },
    {
      key: "cron",
      label: "Scheduled Cron Jobs",
      configured: features.cron,
      description:
        "Authenticates scheduled inventory reservation expiry sweeps.",
      envHint: "CRON_SECRET",
    },
    {
      key: "sms",
      label: "SMS Gateway",
      configured: features.sms,
      description: "Optional SMS order notifications adapter.",
      envHint: "SMS_PROVIDER, SMS_API_KEY",
    },
    {
      key: "whatsapp",
      label: "WhatsApp Messaging",
      configured: features.whatsapp,
      description: "Optional WhatsApp order notifications adapter.",
      envHint: "WHATSAPP_PROVIDER, WHATSAPP_API_KEY",
    },
  ];
}

async function readSettingDirect(dbOrTx: DbOrTx, key: string) {
  const [row] = await dbOrTx
    .select({ value: storeSettings.value })
    .from(storeSettings)
    .where(eq(storeSettings.key, key))
    .limit(1);
  return row?.value ?? null;
}

export async function getAdminSettings() {
  const [storeRaw, socialRaw, deliveryRaw] = await Promise.all([
    readSettingDirect(db, "store"),
    readSettingDirect(db, "social"),
    readSettingDirect(db, "delivery"),
  ]);

  const storeParsed = storeSettingsValueSchema.safeParse(storeRaw ?? {});
  const socialParsed = socialSettingsValueSchema.safeParse(socialRaw ?? {});
  const deliveryParsed = deliverySettingsValueSchema.safeParse(deliveryRaw ?? {});

  const store = storeParsed.success
    ? storeParsed.data
    : storeSettingsValueSchema.parse({});
  const social = socialParsed.success
    ? socialParsed.data
    : socialSettingsValueSchema.parse({});
  const delivery = deliveryParsed.success
    ? deliveryParsed.data
    : deliverySettingsValueSchema.parse({});

  return {
    store,
    social,
    delivery,
    integrations: getIntegrationStatuses(),
    hasReplaceBeforeLaunchWarning: JSON.stringify(store).includes(
      "[[REPLACE BEFORE LAUNCH]]",
    ),
  };
}

export async function updateStoreSettings(
  ctx: StaffContext,
  input: StoreSettingsValue,
) {
  assertCan(ctx, "settings.write");
  const validated = storeSettingsValueSchema.parse(input);

  return db.transaction(async (tx) => {
    const prev = await readSettingDirect(tx, "store");
    await tx
      .insert(storeSettings)
      .values({
        key: "store",
        value: validated,
        updatedBy: ctx.user.id,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: storeSettings.key,
        set: {
          value: validated,
          updatedBy: ctx.user.id,
          updatedAt: new Date(),
        },
      });

    await audit(tx, ctx, {
      action: "settings.store_update",
      entityType: "store_settings",
      entityId: "store",
      before: prev,
      after: validated,
    });

    return validated;
  });
}

export async function updateSocialSettings(
  ctx: StaffContext,
  input: SocialSettingsValue,
) {
  assertCan(ctx, "settings.write");
  const validated = socialSettingsValueSchema.parse(input);

  return db.transaction(async (tx) => {
    const prev = await readSettingDirect(tx, "social");
    await tx
      .insert(storeSettings)
      .values({
        key: "social",
        value: validated,
        updatedBy: ctx.user.id,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: storeSettings.key,
        set: {
          value: validated,
          updatedBy: ctx.user.id,
          updatedAt: new Date(),
        },
      });

    await audit(tx, ctx, {
      action: "settings.social_update",
      entityType: "store_settings",
      entityId: "social",
      before: prev,
      after: validated,
    });

    return validated;
  });
}

export async function updateDeliverySettings(
  ctx: StaffContext,
  input: DeliverySettingsValue,
) {
  assertCan(ctx, "settings.write");
  const validated = deliverySettingsValueSchema.parse(input);

  return db.transaction(async (tx) => {
    const prev = await readSettingDirect(tx, "delivery");
    await tx
      .insert(storeSettings)
      .values({
        key: "delivery",
        value: validated,
        updatedBy: ctx.user.id,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: storeSettings.key,
        set: {
          value: validated,
          updatedBy: ctx.user.id,
          updatedAt: new Date(),
        },
      });

    await audit(tx, ctx, {
      action: "settings.delivery_update",
      entityType: "store_settings",
      entityId: "delivery",
      before: prev,
      after: validated,
    });

    return validated;
  });
}

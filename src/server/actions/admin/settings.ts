"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import {
  updateDeliverySettings,
  updateSocialSettings,
  updateStoreSettings,
} from "@/server/services/admin-settings";
import {
  deliverySettingsValueSchema,
  socialSettingsValueSchema,
  storeSettingsValueSchema,
} from "@/server/validators/settings";

export const updateStoreSettingsAction = action(
  storeSettingsValueSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "settings.write");

    const saved = await updateStoreSettings(ctx, input);
    updateTag("settings");
    updateTag("settings:store");
    revalidatePath("/admin/settings");
    return saved;
  },
);

export const updateSocialSettingsAction = action(
  socialSettingsValueSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "settings.write");

    const saved = await updateSocialSettings(ctx, input);
    updateTag("settings");
    updateTag("settings:social");
    revalidatePath("/admin/settings");
    return saved;
  },
);

export const updateDeliverySettingsAction = action(
  deliverySettingsValueSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "settings.write");

    const saved = await updateDeliverySettings(ctx, input);
    updateTag("settings");
    updateTag("settings:delivery");
    revalidatePath("/admin/settings");
    return saved;
  },
);

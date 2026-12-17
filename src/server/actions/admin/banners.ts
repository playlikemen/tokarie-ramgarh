"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import {
  deleteBanner,
  reorderBanner,
  toggleBannerActive,
  updateBannerSettings,
  upsertBanner,
} from "@/server/services/admin-content";
import {
  deleteBannerSchema,
  reorderBannerSchema,
  toggleBannerActiveSchema,
  upsertBannerSchema,
} from "@/server/validators/admin-content";
import { bannerSettingsValueSchema } from "@/server/validators/settings";

function invalidateBannerPaths() {
  updateTag("banners");
  updateTag("homepage");
  updateTag("settings");
  updateTag("settings:banners");
  revalidatePath("/admin/banners");
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/categories");
}

export const upsertBannerAction = action(upsertBannerSchema, async (input) => {
  const hdrs = await headers();
  const ctx = await requireStaff(hdrs);
  assertCan(ctx, "content.write");

  const saved = await upsertBanner(ctx, input);
  invalidateBannerPaths();
  return saved;
});

export const deleteBannerAction = action(deleteBannerSchema, async (input) => {
  const hdrs = await headers();
  const ctx = await requireStaff(hdrs);
  assertCan(ctx, "content.write");

  const deleted = await deleteBanner(ctx, input.id);
  invalidateBannerPaths();
  return deleted;
});

export const toggleBannerActiveAction = action(
  toggleBannerActiveSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "content.write");

    const updated = await toggleBannerActive(ctx, input.id, input.isActive);
    invalidateBannerPaths();
    return updated;
  },
);

export const reorderBannerAction = action(
  reorderBannerSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "content.write");

    const res = await reorderBanner(ctx, input.id, input.direction);
    invalidateBannerPaths();
    return res;
  },
);

export const updateBannerSettingsAction = action(
  bannerSettingsValueSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "content.write");

    const saved = await updateBannerSettings(ctx, input);
    invalidateBannerPaths();
    return saved;
  },
);

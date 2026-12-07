"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import { deleteBanner, upsertBanner } from "@/server/services/admin-content";
import {
  deleteBannerSchema,
  upsertBannerSchema,
} from "@/server/validators/admin-content";

export const upsertBannerAction = action(upsertBannerSchema, async (input) => {
  const hdrs = await headers();
  const ctx = await requireStaff(hdrs);
  assertCan(ctx, "content.write");

  const saved = await upsertBanner(ctx, input);
  updateTag("banners");
  updateTag("homepage");
  revalidatePath("/admin/banners");
  return saved;
});

export const deleteBannerAction = action(deleteBannerSchema, async (input) => {
  const hdrs = await headers();
  const ctx = await requireStaff(hdrs);
  assertCan(ctx, "content.write");

  const deleted = await deleteBanner(ctx, input.id);
  updateTag("banners");
  updateTag("homepage");
  revalidatePath("/admin/banners");
  return deleted;
});

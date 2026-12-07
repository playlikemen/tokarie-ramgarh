"use server";

import { revalidatePath, updateTag } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import {
  createSeller,
  toggleSellerStatus,
  updateSeller,
  verifySeller,
} from "@/server/services/admin-sellers";
import {
  createSellerSchema,
  toggleSellerStatusSchema,
  updateSellerSchema,
  verifySellerSchema,
} from "@/server/validators/admin-sellers";

export const createSellerAction = action(createSellerSchema, async (input) => {
  const hdrs = await headers();
  const ctx = await requireStaff(hdrs);
  assertCan(ctx, "sellers.write");

  const seller = await createSeller(ctx, input);
  updateTag("sellers");
  updateTag("homepage");
  updateTag("localities");
  updateTag("products");
  revalidatePath("/admin/sellers");
  return seller;
});

export const updateSellerAction = action(updateSellerSchema, async (input) => {
  const hdrs = await headers();
  const ctx = await requireStaff(hdrs);
  assertCan(ctx, "sellers.write");

  const result = await updateSeller(ctx, input);
  updateTag("sellers");
  updateTag(`seller:${result.seller.slug}`);
  if (result.previousSlug !== result.seller.slug) {
    updateTag(`seller:${result.previousSlug}`);
  }
  updateTag("homepage");
  updateTag("localities");
  updateTag("products");
  revalidatePath("/admin/sellers");
  revalidatePath(`/admin/sellers/${result.seller.id}`);
  return result.seller;
});

export const verifySellerAction = action(verifySellerSchema, async (input) => {
  const hdrs = await headers();
  const ctx = await requireStaff(hdrs);
  assertCan(ctx, "sellers.write");

  const seller = await verifySeller(ctx, input);
  updateTag("sellers");
  updateTag(`seller:${seller.slug}`);
  updateTag("homepage");
  updateTag("products");
  revalidatePath("/admin/sellers");
  revalidatePath(`/admin/sellers/${seller.id}`);
  return seller;
});

export const toggleSellerStatusAction = action(
  toggleSellerStatusSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "sellers.write");

    const seller = await toggleSellerStatus(ctx, input);
    updateTag("sellers");
    updateTag(`seller:${seller.slug}`);
    updateTag("homepage");
    updateTag("localities");
    updateTag("products");
    revalidatePath("/admin/sellers");
    revalidatePath(`/admin/sellers/${seller.id}`);
    return seller;
  },
);

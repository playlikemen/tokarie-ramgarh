"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import {
  createAdminCoupon,
  deleteAdminCoupon,
  toggleAdminCouponActive,
  updateAdminCoupon,
} from "@/server/services/admin-coupons";
import {
  createCouponSchema,
  deleteCouponSchema,
  toggleCouponActiveSchema,
  updateCouponSchema,
} from "@/server/validators/admin-coupons";

export const createCouponAction = action(
  createCouponSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "coupons.write");

    const created = await createAdminCoupon(ctx, input);
    revalidatePath("/admin/coupons");
    return created;
  },
);

export const updateCouponAction = action(
  updateCouponSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "coupons.write");

    const updated = await updateAdminCoupon(ctx, input);
    revalidatePath("/admin/coupons");
    return updated;
  },
);

export const toggleCouponActiveAction = action(
  toggleCouponActiveSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "coupons.write");

    const result = await toggleAdminCouponActive(ctx, input);
    revalidatePath("/admin/coupons");
    return result;
  },
);

export const deleteCouponAction = action(
  deleteCouponSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "coupons.write");

    const result = await deleteAdminCoupon(ctx, input);
    revalidatePath("/admin/coupons");
    return result;
  },
);

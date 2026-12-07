"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import {
  generateAdminCustomerPasswordResetLink,
  setAdminCustomerStatus,
} from "@/server/services/admin-customers";
import {
  generateCustomerResetLinkSchema,
  setCustomerStatusSchema,
} from "@/server/validators/admin-customers";

export const setCustomerStatusAction = action(
  setCustomerStatusSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "customers.manage_status");

    const res = await setAdminCustomerStatus(ctx, input);
    revalidatePath("/admin/customers");
    revalidatePath(`/admin/customers/${input.customerId}`);
    return res;
  },
);

export const generateCustomerResetLinkAction = action(
  generateCustomerResetLinkSchema,
  async (input) => {
    const hdrs = await headers();
    const ctx = await requireStaff(hdrs);
    assertCan(ctx, "customers.manage_status");

    return generateAdminCustomerPasswordResetLink(ctx, input);
  },
);

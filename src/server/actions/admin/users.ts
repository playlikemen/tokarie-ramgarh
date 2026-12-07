"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import {
  promoteOrAddStaff,
  updateStaffMember,
} from "@/server/services/admin-rbac";
import {
  promoteStaffSchema,
  updateStaffSchema,
} from "@/server/validators/admin-rbac";

export const promoteStaffAction = action(promoteStaffSchema, async (input) => {
  const hdrs = await headers();
  const ctx = await requireStaff(hdrs);
  assertCan(ctx, "staff.manage");

  const saved = await promoteOrAddStaff(ctx, input);
  revalidatePath("/admin/users");
  return saved;
});

export const updateStaffAction = action(updateStaffSchema, async (input) => {
  const hdrs = await headers();
  const ctx = await requireStaff(hdrs);
  assertCan(ctx, "staff.manage");

  const updated = await updateStaffMember(ctx, input);
  revalidatePath("/admin/users");
  return updated;
});

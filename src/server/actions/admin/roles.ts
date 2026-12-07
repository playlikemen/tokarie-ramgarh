"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireStaff } from "@/server/auth/guards";
import { assertCan } from "@/server/rbac/can";
import {
  createCustomRole,
  updateRolePermissions,
} from "@/server/services/admin-rbac";
import {
  createRoleSchema,
  updateRoleSchema,
} from "@/server/validators/admin-rbac";

export const createRoleAction = action(createRoleSchema, async (input) => {
  const hdrs = await headers();
  const ctx = await requireStaff(hdrs);
  assertCan(ctx, "roles.manage");

  const created = await createCustomRole(ctx, input);
  revalidatePath("/admin/roles");
  revalidatePath("/admin/users");
  return created;
});

export const updateRoleAction = action(updateRoleSchema, async (input) => {
  const hdrs = await headers();
  const ctx = await requireStaff(hdrs);
  assertCan(ctx, "roles.manage");

  const updated = await updateRolePermissions(ctx, input);
  revalidatePath("/admin/roles");
  revalidatePath("/admin/users");
  return updated;
});

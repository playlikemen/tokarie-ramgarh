import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import type { StaffContext } from "@/server/auth/guards";
import { db, type DbOrTx } from "@/server/db/client";
import { user as userTable } from "@/server/db/schema/auth";
import {
  permissions as permissionsTable,
  rolePermissions,
  roles,
  staffMembers,
} from "@/server/db/schema/rbac";
import { AppError } from "@/server/errors";
import { assertCan } from "@/server/rbac/can";
import {
  isPermission,
  PERMISSION_DETAILS,
  PERMISSIONS,
  SYSTEM_ROLE_KEYS,
  type Permission,
} from "@/server/rbac/permissions";
import { audit } from "@/server/services/audit";
import type {
  CreateRoleInput,
  PromoteStaffInput,
  UpdateRoleInput,
  UpdateStaffInput,
} from "@/server/validators/admin-rbac";

export interface AdminStaffMemberRow {
  userId: string;
  name: string;
  email: string;
  userStatus: "active" | "suspended";
  roleId: string;
  roleKey: string;
  roleName: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdminRoleOption {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
}

export interface AdminRoleDetail extends AdminRoleOption {
  permissions: Permission[];
  staffCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export async function listStaffMembers() {
  const [staffRows, roleRows] = await Promise.all([
    db
      .select({
        userId: staffMembers.userId,
        name: userTable.name,
        email: userTable.email,
        userStatus: userTable.status,
        roleId: roles.id,
        roleKey: roles.key,
        roleName: roles.name,
        isActive: staffMembers.isActive,
        createdAt: staffMembers.createdAt,
        updatedAt: staffMembers.updatedAt,
      })
      .from(staffMembers)
      .innerJoin(userTable, eq(staffMembers.userId, userTable.id))
      .innerJoin(roles, eq(staffMembers.roleId, roles.id))
      .orderBy(desc(staffMembers.isActive), asc(roles.key), asc(userTable.name)),
    db
      .select({
        id: roles.id,
        key: roles.key,
        name: roles.name,
        description: roles.description,
        isSystem: roles.isSystem,
      })
      .from(roles)
      .orderBy(desc(roles.isSystem), asc(roles.name)),
  ]);

  const activeSuperAdminCount = staffRows.filter(
    (s) => s.isActive && s.roleKey === "super_admin",
  ).length;

  return {
    staff: staffRows satisfies AdminStaffMemberRow[],
    roles: roleRows satisfies AdminRoleOption[],
    activeSuperAdminCount,
  };
}

async function assertNotRemovingLastSuperAdmin(
  tx: DbOrTx,
  targetUserId: string,
  superAdminRoleId: string,
): Promise<void> {
  const activeSuperAdmins = await tx
    .select({ userId: staffMembers.userId })
    .from(staffMembers)
    .where(
      and(
        eq(staffMembers.roleId, superAdminRoleId),
        eq(staffMembers.isActive, true),
      ),
    )
    .for("update");

  const remaining = activeSuperAdmins.filter((s) => s.userId !== targetUserId);
  if (remaining.length === 0) {
    throw AppError.conflict(
      "Cannot deactivate or demote the last active Super Admin.",
    );
  }
}

const isSuperAdmin = (ctx: StaffContext) => ctx.role.key === "super_admin";

function assertHoldsPermissions(
  ctx: StaffContext,
  perms: readonly string[],
): void {
  if (isSuperAdmin(ctx)) return;
  const missing = perms.filter(
    (p) => isPermission(p) && !ctx.permissions.has(p),
  );
  if (missing.length > 0) {
    throw AppError.forbidden(
      `You cannot grant permissions you do not hold: ${missing.join(", ")}.`,
    );
  }
}

async function assertCanGrant(
  tx: DbOrTx,
  ctx: StaffContext,
  roleId: string,
  roleKey: string,
): Promise<void> {
  if (roleKey === "super_admin") {
    if (!isSuperAdmin(ctx)) {
      throw AppError.forbidden("Only a Super Admin can grant the Super Admin role.");
    }
    return;
  }

  const rolePermRows = await tx
    .select({ key: permissionsTable.key })
    .from(rolePermissions)
    .innerJoin(
      permissionsTable,
      eq(rolePermissions.permissionId, permissionsTable.id),
    )
    .where(eq(rolePermissions.roleId, roleId));

  assertHoldsPermissions(
    ctx,
    rolePermRows.map((r) => r.key),
  );
}

function assertCanModifyStaff(
  ctx: StaffContext,
  targetUserId: string,
  currentRoleKey: string | undefined,
): void {
  if (targetUserId === ctx.user.id) {
    throw AppError.forbidden("You cannot change your own staff role.");
  }
  if (currentRoleKey === "super_admin" && !isSuperAdmin(ctx)) {
    throw AppError.forbidden("Only a Super Admin can modify another Super Admin.");
  }
}

export async function promoteOrAddStaff(
  ctx: StaffContext,
  input: PromoteStaffInput,
) {
  assertCan(ctx, "staff.manage");

  return db.transaction(async (tx) => {
    const [targetUser] = await tx
      .select({
        id: userTable.id,
        name: userTable.name,
        email: userTable.email,
        emailVerified: userTable.emailVerified,
        status: userTable.status,
      })
      .from(userTable)
      .where(eq(userTable.email, input.email.toLowerCase()))
      .limit(1);

    if (!targetUser) {
      throw AppError.notFound(
        "No registered user account found with that email. Ask the user to register first.",
      );
    }

    const [existingStaff] = await tx
      .select({
        userId: staffMembers.userId,
        roleId: staffMembers.roleId,
        isActive: staffMembers.isActive,
        roleKey: roles.key,
      })
      .from(staffMembers)
      .innerJoin(roles, eq(staffMembers.roleId, roles.id))
      .where(eq(staffMembers.userId, targetUser.id))
      .limit(1);

    assertCanModifyStaff(ctx, targetUser.id, existingStaff?.roleKey);

    if (targetUser.status === "suspended") {
      throw AppError.conflict("Cannot assign staff role to a suspended user.");
    }
    if (!targetUser.emailVerified) {
      throw AppError.conflict(
        "This user must verify their email first (for example by signing in once with Google) before receiving staff access.",
      );
    }

    const [targetRole] = await tx
      .select()
      .from(roles)
      .where(eq(roles.id, input.roleId))
      .limit(1);

    if (!targetRole) {
      throw AppError.notFound("Selected role does not exist.");
    }

    await assertCanGrant(tx, ctx, targetRole.id, targetRole.key);

    if (
      existingStaff &&
      existingStaff.isActive &&
      existingStaff.roleKey === "super_admin" &&
      targetRole.key !== "super_admin"
    ) {
      await assertNotRemovingLastSuperAdmin(
        tx,
        targetUser.id,
        existingStaff.roleId,
      );
    }

    const [saved] = await tx
      .insert(staffMembers)
      .values({
        userId: targetUser.id,
        roleId: targetRole.id,
        isActive: true,
        createdBy: ctx.user.id,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: staffMembers.userId,
        set: {
          roleId: targetRole.id,
          isActive: true,
          updatedAt: new Date(),
        },
      })
      .returning();

    if (!saved) {
      throw AppError.internal("Failed to save staff assignment.");
    }

    await audit(tx, ctx, {
      action: existingStaff ? "staff.update_role" : "staff.promote",
      entityType: "staff_member",
      entityId: targetUser.id,
      before: existingStaff
        ? {
            roleId: existingStaff.roleId,
            roleKey: existingStaff.roleKey,
            isActive: existingStaff.isActive,
          }
        : null,
      after: {
        userId: targetUser.id,
        roleId: targetRole.id,
        roleKey: targetRole.key,
        isActive: true,
      },
    });

    return saved;
  });
}

export async function updateStaffMember(
  ctx: StaffContext,
  input: UpdateStaffInput,
) {
  assertCan(ctx, "staff.manage");

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({
        userId: staffMembers.userId,
        roleId: staffMembers.roleId,
        isActive: staffMembers.isActive,
        roleKey: roles.key,
      })
      .from(staffMembers)
      .innerJoin(roles, eq(staffMembers.roleId, roles.id))
      .where(eq(staffMembers.userId, input.userId))
      .limit(1);

    if (!existing) {
      throw AppError.notFound("Staff member not found.");
    }

    assertCanModifyStaff(ctx, existing.userId, existing.roleKey);

    const [targetRole] = await tx
      .select()
      .from(roles)
      .where(eq(roles.id, input.roleId))
      .limit(1);

    if (!targetRole) {
      throw AppError.notFound("Selected role does not exist.");
    }

    if (input.isActive || targetRole.id !== existing.roleId) {
      await assertCanGrant(tx, ctx, targetRole.id, targetRole.key);
    }

    const wasActiveSuperAdmin =
      existing.isActive && existing.roleKey === "super_admin";
    const remainsActiveSuperAdmin =
      input.isActive && targetRole.key === "super_admin";

    if (wasActiveSuperAdmin && !remainsActiveSuperAdmin) {
      await assertNotRemovingLastSuperAdmin(
        tx,
        existing.userId,
        existing.roleId,
      );
    }

    const [updated] = await tx
      .update(staffMembers)
      .set({
        roleId: targetRole.id,
        isActive: input.isActive,
        updatedAt: new Date(),
      })
      .where(eq(staffMembers.userId, existing.userId))
      .returning();

    if (!updated) {
      throw AppError.internal("Failed to update staff member.");
    }

    await audit(tx, ctx, {
      action: "staff.update",
      entityType: "staff_member",
      entityId: existing.userId,
      before: {
        roleId: existing.roleId,
        roleKey: existing.roleKey,
        isActive: existing.isActive,
      },
      after: {
        roleId: targetRole.id,
        roleKey: targetRole.key,
        isActive: input.isActive,
      },
    });

    return updated;
  });
}

export async function listRolesWithPermissions(): Promise<{
  roles: AdminRoleDetail[];
  permissionCatalogue: Array<{ key: Permission; description: string }>;
}> {
  const [roleRows, rpRows, staffCounts] = await Promise.all([
    db
      .select()
      .from(roles)
      .orderBy(desc(roles.isSystem), asc(roles.name)),
    db
      .select({
        roleId: rolePermissions.roleId,
        permissionKey: permissionsTable.key,
      })
      .from(rolePermissions)
      .innerJoin(
        permissionsTable,
        eq(rolePermissions.permissionId, permissionsTable.id),
      ),
    db
      .select({
        roleId: staffMembers.roleId,
        cnt: sql<number>`count(*)::int`,
      })
      .from(staffMembers)
      .groupBy(staffMembers.roleId),
  ]);

  const permsByRole = new Map<string, Permission[]>();
  for (const row of rpRows) {
    if (!isPermission(row.permissionKey)) continue;
    const list = permsByRole.get(row.roleId) ?? [];
    list.push(row.permissionKey);
    permsByRole.set(row.roleId, list);
  }

  const countByRole = new Map(staffCounts.map((s) => [s.roleId, s.cnt]));

  return {
    roles: roleRows.map((r) => ({
      ...r,
      permissions: permsByRole.get(r.id) ?? [],
      staffCount: countByRole.get(r.id) ?? 0,
    })),
    permissionCatalogue: PERMISSIONS.map((key) => ({
      key,
      description: PERMISSION_DETAILS[key],
    })),
  };
}

function validatePermissionList(rawList: string[]): Permission[] {
  const unique = Array.from(new Set(rawList));
  const valid: Permission[] = [];
  for (const key of unique) {
    if (!isPermission(key)) {
      throw AppError.validation(`Unknown permission: ${key}`, {
        permissions: [`Invalid permission key: ${key}`],
      });
    }
    valid.push(key);
  }
  if (valid.length === 0) {
    throw AppError.validation("Select at least one permission.", {
      permissions: ["At least one permission is required."],
    });
  }
  return valid;
}

async function ensurePermissionIds(
  tx: DbOrTx,
  permKeys: Permission[],
): Promise<Map<Permission, string>> {
  for (const key of permKeys) {
    await tx
      .insert(permissionsTable)
      .values({
        key,
        description: PERMISSION_DETAILS[key],
      })
      .onConflictDoNothing({ target: permissionsTable.key });
  }

  const rows = await tx
    .select({ id: permissionsTable.id, key: permissionsTable.key })
    .from(permissionsTable)
    .where(inArray(permissionsTable.key, permKeys));

  return new Map(rows.map((r) => [r.key as Permission, r.id]));
}

export async function createCustomRole(
  ctx: StaffContext,
  input: CreateRoleInput,
) {
  assertCan(ctx, "roles.manage");

  const validPerms = validatePermissionList(input.permissions);
  assertHoldsPermissions(ctx, validPerms);
  const key = input.key.trim().toLowerCase();

  if ((SYSTEM_ROLE_KEYS as readonly string[]).includes(key)) {
    throw AppError.conflict("Cannot reuse a reserved system role key.");
  }

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.key, key))
      .limit(1);
    if (existing) {
      throw AppError.conflict(`Role key "${key}" already exists.`);
    }

    const permMap = await ensurePermissionIds(tx, validPerms);

    const [created] = await tx
      .insert(roles)
      .values({
        key,
        name: input.name.trim(),
        description: input.description?.trim() || null,
        isSystem: false,
      })
      .returning();

    if (!created) {
      throw AppError.internal("Failed to create role.");
    }

    await tx.insert(rolePermissions).values(
      validPerms.map((p) => ({
        roleId: created.id,
        permissionId: permMap.get(p)!,
      })),
    );

    await audit(tx, ctx, {
      action: "role.create",
      entityType: "role",
      entityId: created.id,
      after: {
        key: created.key,
        name: created.name,
        isSystem: created.isSystem,
        permissions: validPerms,
      },
    });

    return {
      ...created,
      permissions: validPerms,
    };
  });
}

export async function updateRolePermissions(
  ctx: StaffContext,
  input: UpdateRoleInput,
) {
  assertCan(ctx, "roles.manage");

  const validPerms = validatePermissionList(input.permissions);
  assertHoldsPermissions(ctx, validPerms);

  if (input.id === ctx.role.id) {
    throw AppError.forbidden("You cannot modify the role you are assigned to.");
  }

  return db.transaction(async (tx) => {
    const [role] = await tx
      .select()
      .from(roles)
      .where(eq(roles.id, input.id))
      .limit(1);

    if (!role) {
      throw AppError.notFound("Role not found.");
    }

    if (role.key === "super_admin") {
      throw AppError.forbidden(
        "The super_admin role is locked and cannot be modified or lose roles.manage.",
      );
    }

    if (role.isSystem) {
      throw AppError.forbidden(
        "System roles cannot be modified. Create a custom role instead.",
      );
    }

    const prevPermRows = await tx
      .select({ key: permissionsTable.key })
      .from(rolePermissions)
      .innerJoin(
        permissionsTable,
        eq(rolePermissions.permissionId, permissionsTable.id),
      )
      .where(eq(rolePermissions.roleId, role.id));
    const prevPerms = prevPermRows.map((p) => p.key);

    const permMap = await ensurePermissionIds(tx, validPerms);

    const [updated] = await tx
      .update(roles)
      .set({
        name: input.name.trim(),
        description: input.description?.trim() || null,
        updatedAt: new Date(),
      })
      .where(eq(roles.id, role.id))
      .returning();

    if (!updated) {
      throw AppError.internal("Failed to update role.");
    }

    await tx
      .delete(rolePermissions)
      .where(eq(rolePermissions.roleId, role.id));

    await tx.insert(rolePermissions).values(
      validPerms.map((p) => ({
        roleId: role.id,
        permissionId: permMap.get(p)!,
      })),
    );

    await audit(tx, ctx, {
      action: "role.update",
      entityType: "role",
      entityId: role.id,
      before: {
        name: role.name,
        description: role.description,
        permissions: prevPerms,
      },
      after: {
        name: updated.name,
        description: updated.description,
        permissions: validPerms,
      },
    });

    return {
      ...updated,
      permissions: validPerms,
    };
  });
}

import "server-only";
import { eq, inArray } from "drizzle-orm";
import type { DbOrTx } from "@/server/db/client";
import {
  permissions as permissionsTable,
  rolePermissions,
  roles as rolesTable,
} from "@/server/db/schema/rbac";
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_DESCRIPTIONS,
  PERMISSIONS,
  SYSTEM_ROLE_KEYS,
  type SystemRoleKey,
} from "./permissions";

const ROLE_META: Record<
  SystemRoleKey,
  { name: string; description: string }
> = {
  super_admin: {
    name: "Super Admin",
    description: "Full marketplace, settings, staff, and role administration.",
  },
  admin: {
    name: "Admin",
    description:
      "Manage catalog, categories, orders, customers, sellers, coupons, and content.",
  },
  operations_manager: {
    name: "Operations Manager",
    description:
      "Fulfil orders, update tracking/shipping, and manage operational inventory.",
  },
};

/**
 * Upserts canonical permissions and system roles into the database.
 */
export async function syncRbacDefaults(db: DbOrTx): Promise<void> {
  for (const key of PERMISSIONS) {
    await db
      .insert(permissionsTable)
      .values({
        key,
        description: PERMISSION_DESCRIPTIONS[key],
      })
      .onConflictDoUpdate({
        target: permissionsTable.key,
        set: {
          description: PERMISSION_DESCRIPTIONS[key],
          updatedAt: new Date(),
        },
      });
  }

  const allPermRows = await db
    .select({ id: permissionsTable.id, key: permissionsTable.key })
    .from(permissionsTable)
    .where(inArray(permissionsTable.key, [...PERMISSIONS]));
  const permIdByKey = new Map(allPermRows.map((r) => [r.key, r.id]));

  for (const roleKey of SYSTEM_ROLE_KEYS) {
    const meta = ROLE_META[roleKey];
    const [existingRole] = await db
      .select({ id: rolesTable.id })
      .from(rolesTable)
      .where(eq(rolesTable.key, roleKey))
      .limit(1);

    let roleId: string;
    if (existingRole) {
      roleId = existingRole.id;
    } else {
      const [inserted] = await db
        .insert(rolesTable)
        .values({
          key: roleKey,
          name: meta.name,
          description: meta.description,
          isSystem: true,
        })
        .returning({ id: rolesTable.id });
      if (!inserted) throw new Error(`Failed to insert role ${roleKey}`);
      roleId = inserted.id;
    }

    const expectedPerms = DEFAULT_ROLE_PERMISSIONS[roleKey];
    for (const permKey of expectedPerms) {
      const permId = permIdByKey.get(permKey);
      if (!permId) continue;
      await db
        .insert(rolePermissions)
        .values({ roleId, permissionId: permId })
        .onConflictDoNothing();
    }
  }
}

import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { and, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { session as sessionTable, user as userTable } from "@/server/db/schema/auth";
import {
  permissions as permissionsTable,
  rolePermissions,
  roles,
  staffMembers,
} from "@/server/db/schema/rbac";
import { AppError } from "@/server/errors";
import { hashIp } from "@/server/log";
import { PERMISSIONS, type Permission } from "@/server/rbac/permissions";
import { auth } from "./auth";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  phone: string | null;
  status: "active" | "suspended";
}

export interface AuthSession {
  session: {
    id: string;
    token: string;
    expiresAt: Date;
    userId: string;
  };
  user: SessionUser;
  ipHash: string | null;
  userAgent: string | null;
}

export interface StaffContext {
  user: SessionUser;
  role: {
    id: string;
    key: string;
    name: string;
  };
  permissions: ReadonlySet<Permission>;
  ipHash: string | null;
  userAgent: string | null;
}

const VALID_PERMISSIONS = new Set<string>(PERMISSIONS);

async function resolveSessionFromHeaders(
  hdrs: Headers,
): Promise<AuthSession | null> {
  const res = await auth.api.getSession({ headers: hdrs });
  if (!res) return null;

  const [dbUser] = await db
    .select({
      id: userTable.id,
      name: userTable.name,
      email: userTable.email,
      emailVerified: userTable.emailVerified,
      image: userTable.image,
      phone: userTable.phone,
      status: userTable.status,
    })
    .from(userTable)
    .where(eq(userTable.id, res.user.id))
    .limit(1);

  if (!dbUser) return null;

  if (dbUser.status === "suspended") {
    await db
      .delete(sessionTable)
      .where(eq(sessionTable.id, res.session.id));
    return null;
  }

  const forwarded = hdrs.get("x-forwarded-for");
  const rawIp = forwarded ? forwarded.split(",")[0]?.trim() : hdrs.get("x-real-ip");

  return {
    session: {
      id: res.session.id,
      token: res.session.token,
      expiresAt: res.session.expiresAt,
      userId: res.session.userId,
    },
    user: {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      emailVerified: dbUser.emailVerified,
      image: dbUser.image,
      phone: dbUser.phone,
      status: dbUser.status,
    },
    ipHash: hashIp(rawIp),
    userAgent: hdrs.get("user-agent"),
  };
}

export const getSession = cache(async (): Promise<AuthSession | null> => {
  const hdrs = await headers();
  return resolveSessionFromHeaders(hdrs);
});

export async function getSessionFromHeaders(
  hdrs: Headers,
): Promise<AuthSession | null> {
  return resolveSessionFromHeaders(hdrs);
}

/**
 * Requires an active authenticated user. Throws AppError("UNAUTHENTICATED") when absent or suspended.
 */
export async function requireUser(hdrs?: Headers): Promise<SessionUser> {
  const current = hdrs
    ? await resolveSessionFromHeaders(hdrs)
    : await getSession();
  if (!current) {
    throw AppError.unauthenticated();
  }
  return current.user;
}

/**
 * Page-level customer guard that redirects unauthenticated users to /login?next=...
 */
export async function requireUserPage(nextPath = "/account"): Promise<SessionUser> {
  const current = await getSession();
  if (!current) {
    const safeNext = nextPath.startsWith("/") && !nextPath.startsWith("//")
      ? nextPath
      : "/account";
    redirect(`/login?next=${encodeURIComponent(safeNext)}`);
  }
  return current.user;
}

export async function loadStaffContextForUser(
  userObj: SessionUser,
  meta?: { ipHash: string | null; userAgent: string | null },
): Promise<StaffContext> {
  if (userObj.status === "suspended") {
    throw AppError.forbidden("Account suspended.");
  }

  const [staff] = await db
    .select({
      roleId: roles.id,
      roleKey: roles.key,
      roleName: roles.name,
      isActive: staffMembers.isActive,
    })
    .from(staffMembers)
    .innerJoin(roles, eq(staffMembers.roleId, roles.id))
    .where(
      and(
        eq(staffMembers.userId, userObj.id),
        eq(staffMembers.isActive, true),
      ),
    )
    .limit(1);

  if (!staff) {
    throw AppError.forbidden("Staff access required.");
  }

  const permRows = await db
    .select({ key: permissionsTable.key })
    .from(rolePermissions)
    .innerJoin(
      permissionsTable,
      eq(rolePermissions.permissionId, permissionsTable.id),
    )
    .where(eq(rolePermissions.roleId, staff.roleId));

  const perms = new Set<Permission>();
  for (const row of permRows) {
    if (VALID_PERMISSIONS.has(row.key)) {
      perms.add(row.key as Permission);
    }
  }

  return {
    user: userObj,
    role: {
      id: staff.roleId,
      key: staff.roleKey,
      name: staff.roleName,
    },
    permissions: perms,
    ipHash: meta?.ipHash ?? null,
    userAgent: meta?.userAgent ?? null,
  };
}

/**
 * Requires an active staff member and returns their role + permission set.
 * Throws AppError("UNAUTHENTICATED" | "FORBIDDEN") on failure.
 */
export async function requireStaff(hdrs?: Headers): Promise<StaffContext> {
  const current = hdrs
    ? await resolveSessionFromHeaders(hdrs)
    : await getSession();
  if (!current) {
    throw AppError.unauthenticated();
  }
  return loadStaffContextForUser(current.user, {
    ipHash: current.ipHash,
    userAgent: current.userAgent,
  });
}

/**
 * Page-level staff guard for /admin. Calls notFound() for non-staff so /admin is not enumerated.
 */
export async function requireStaffPage(): Promise<StaffContext> {
  const current = await getSession();
  if (!current) {
    notFound();
  }
  try {
    return await loadStaffContextForUser(current.user, {
      ipHash: current.ipHash,
      userAgent: current.userAgent,
    });
  } catch {
    notFound();
  }
}

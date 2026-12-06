import "server-only";
import { AppError } from "@/server/errors";
import type { Permission } from "./permissions";

export interface PermissionHolder {
  permissions: ReadonlySet<Permission>;
}

export function can(
  ctx: PermissionHolder | null | undefined,
  permission: Permission,
): boolean {
  if (!ctx) return false;
  return ctx.permissions.has(permission);
}

export function assertCan(
  ctx: PermissionHolder | null | undefined,
  permission: Permission,
): void {
  if (!can(ctx, permission)) {
    throw AppError.forbidden(
      `Missing required permission: ${permission}`,
    );
  }
}

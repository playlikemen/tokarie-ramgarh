import { describe, expect, it } from "vitest";
import { AppError } from "@/server/errors";
import { assertCan, can } from "@/server/rbac/can";
import { DEFAULT_ROLE_PERMISSIONS } from "@/server/rbac/permissions";

describe("RBAC can() and assertCan()", () => {
  const opsCtx = {
    permissions: new Set(DEFAULT_ROLE_PERMISSIONS.operations_manager),
  };

  it("checks permissions accurately", () => {
    expect(can(opsCtx, "orders.read")).toBe(true);
    expect(can(opsCtx, "inventory.adjust")).toBe(true);
    expect(can(opsCtx, "products.write")).toBe(false);
    expect(can(null, "orders.read")).toBe(false);
  });

  it("throws AppError FORBIDDEN when permission is missing", () => {
    expect(() => assertCan(opsCtx, "orders.read")).not.toThrow();
    expect(() => assertCan(opsCtx, "products.write")).toThrow(AppError);
    try {
      assertCan(opsCtx, "settings.write");
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).code).toBe("FORBIDDEN");
    }
  });
});

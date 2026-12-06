import { count, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { auth } from "@/server/auth/auth";
import { db } from "@/server/db/client";
import { user as userTable } from "@/server/db/schema/auth";
import {
  categories,
  productVariants,
  products,
  sellers,
} from "@/server/db/schema/catalog";
import { testimonials } from "@/server/db/schema/content";
import { coupons } from "@/server/db/schema/coupons";
import { localities } from "@/server/db/schema/geo";
import {
  permissions as permissionsTable,
  rolePermissions,
  roles as rolesTable,
} from "@/server/db/schema/rbac";
import { runSeed } from "@/server/db/seed";
import { seedOrders } from "@/server/db/seed/orders";
import {
  DEFAULT_ROLE_PERMISSIONS,
  SYSTEM_ROLE_KEYS,
} from "@/server/rbac/permissions";
import {
  closeTestDb,
  ensureTestDbMigrated,
  truncateAllTables,
} from "../setup/db";

describe("Seed script idempotency and RBAC mapping", () => {
  beforeAll(async () => {
    await ensureTestDbMigrated();
  });

  beforeEach(async () => {
    await truncateAllTables();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it("seeds cleanly, is idempotent on repeat runs, and matches RBAC mapping", async () => {
    const first = await runSeed({ silent: true });
    expect(first.credentials.length).toBe(5);
    expect(first.credentials.every((c) => c.created)).toBe(true);

    const [{ value: productCount1 }] = await db
      .select({ value: count() })
      .from(products);
    const [{ value: categoryCount1 }] = await db
      .select({ value: count() })
      .from(categories);
    const [{ value: sellerCount1 }] = await db
      .select({ value: count() })
      .from(sellers);
    const [{ value: variantCount1 }] = await db
      .select({ value: count() })
      .from(productVariants);
    const [{ value: userCount1 }] = await db
      .select({ value: count() })
      .from(userTable);
    const [{ value: couponCount1 }] = await db
      .select({ value: count() })
      .from(coupons);
    const [{ value: localityCount1 }] = await db
      .select({ value: count() })
      .from(localities);
    const [{ value: testimonialCount1 }] = await db
      .select({ value: count() })
      .from(testimonials);

    expect(productCount1).toBe(36);
    expect(sellerCount1).toBe(6);
    expect(userCount1).toBe(5);
    expect(couponCount1).toBe(3);
    expect(localityCount1).toBe(4);
    expect(testimonialCount1).toBe(3);
    expect(categoryCount1).toBeGreaterThan(25);
    expect(variantCount1).toBeGreaterThanOrEqual(36);

    // Every demo product has no origin_locality_id set
    const withOrigin = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.isDemo, false));
    expect(withOrigin.length).toBe(0);

    // Repeat run creates no duplicates
    const second = await runSeed({ silent: true });
    expect(second.credentials.every((c) => !c.created)).toBe(true);

    const [{ value: productCount2 }] = await db
      .select({ value: count() })
      .from(products);
    const [{ value: categoryCount2 }] = await db
      .select({ value: count() })
      .from(categories);
    const [{ value: userCount2 }] = await db
      .select({ value: count() })
      .from(userTable);
    expect(productCount2).toBe(productCount1);
    expect(categoryCount2).toBe(categoryCount1);
    expect(userCount2).toBe(userCount1);

    // Verify RBAC role -> permissions match docs/06-admin-rbac.md
    for (const roleKey of SYSTEM_ROLE_KEYS) {
      const [role] = await db
        .select({ id: rolesTable.id })
        .from(rolesTable)
        .where(eq(rolesTable.key, roleKey))
        .limit(1);
      expect(role).toBeDefined();

      const rows = await db
        .select({ key: permissionsTable.key })
        .from(rolePermissions)
        .innerJoin(
          permissionsTable,
          eq(rolePermissions.permissionId, permissionsTable.id),
        )
        .where(eq(rolePermissions.roleId, role!.id));

      const actual = new Set(rows.map((r) => r.key));
      const expected = new Set<string>(DEFAULT_ROLE_PERMISSIONS[roleKey]);
      expect(actual).toEqual(expected);
    }

    // Verify seeded credentials can sign in through Better Auth API
    const superAdminCred = first.credentials.find(
      (c) => c.email === "superadmin@tokrie.local",
    )!;
    const signInRes = await auth.handler(
      new Request("http://localhost:3000/api/auth/sign-in/email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: superAdminCred.email,
          password: superAdminCred.password,
        }),
      }),
    );
    expect(signInRes.status).toBe(200);

    await expect(seedOrders()).rejects.toThrow("phase 07");
  });
});

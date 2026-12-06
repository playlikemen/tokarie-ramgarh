import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { auth } from "@/server/auth/auth";
import { requireStaff, requireUser } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { user as userTable } from "@/server/db/schema/auth";
import { roles, staffMembers } from "@/server/db/schema/rbac";
import { AppError } from "@/server/errors";
import { assertCan } from "@/server/rbac/can";
import { syncRbacDefaults } from "@/server/rbac/sync";
import {
  closeTestDb,
  ensureTestDbMigrated,
  truncateAllTables,
} from "../setup/db";

function extractCookieHeader(res: Response): string {
  const setCookie = res.headers.getSetCookie?.() ?? [];
  if (setCookie.length > 0) {
    return setCookie.map((c) => c.split(";")[0]).join("; ");
  }
  const single = res.headers.get("set-cookie");
  return single ? single.split(";")[0] ?? "" : "";
}

describe("Better Auth + RBAC integration", () => {
  beforeAll(async () => {
    await ensureTestDbMigrated();
  });

  beforeEach(async () => {
    await truncateAllTables();
    await syncRbacDefaults(db);
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it("registers, signs in, enforces staff RBAC, and blocks suspended users", async () => {
    const email = "customer@example.com";
    const password = "StrongPassword123!";

    // 1. Register via Better Auth HTTP handler
    const signUpReq = new Request(
      "http://localhost:3000/api/auth/sign-up/email",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Test Customer",
          email,
          password,
          phone: "9876543210",
        }),
      },
    );
    const signUpRes = await auth.handler(signUpReq);
    expect(signUpRes.status).toBe(200);
    const signUpJson = (await signUpRes.json()) as {
      user: { id: string; email: string };
    };
    expect(signUpJson.user.email).toBe(email);

    // 2. Sign in via Better Auth HTTP handler
    const signInReq = new Request(
      "http://localhost:3000/api/auth/sign-in/email",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      },
    );
    const signInRes = await auth.handler(signInReq);
    expect(signInRes.status).toBe(200);
    const cookieHeader = extractCookieHeader(signInRes);
    expect(cookieHeader).toContain("tr_auth.session_token=");

    const authedHeaders = new Headers({ cookie: cookieHeader });

    // 3. Regular customer passes requireUser but fails requireStaff
    const authedUser = await requireUser(authedHeaders);
    expect(authedUser.id).toBe(signUpJson.user.id);
    await expect(requireStaff(authedHeaders)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });

    // 4. Promote user to operations_manager
    const [opsRole] = await db
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.key, "operations_manager"))
      .limit(1);
    expect(opsRole).toBeDefined();

    await db.insert(staffMembers).values({
      userId: authedUser.id,
      roleId: opsRole!.id,
      isActive: true,
    });

    const staffCtx = await requireStaff(authedHeaders);
    expect(staffCtx.role.key).toBe("operations_manager");
    expect(() => assertCan(staffCtx, "orders.read")).not.toThrow();
    expect(() => assertCan(staffCtx, "products.write")).toThrow(AppError);

    // 5. Suspend user -> blocked immediately at requireUser
    await db
      .update(userTable)
      .set({ status: "suspended" })
      .where(eq(userTable.id, authedUser.id));

    await expect(requireUser(authedHeaders)).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
  });
});

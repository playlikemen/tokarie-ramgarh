import "server-only";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { env } from "@/env";
import { auth } from "@/server/auth/auth";
import { db } from "@/server/db/client";
import { user as userTable, userAddresses } from "@/server/db/schema/auth";
import { roles, staffMembers } from "@/server/db/schema/rbac";

export interface SeedCredential {
  email: string;
  password: string;
  role: string;
  created: boolean;
}

const DEMO_USERS = [
  {
    name: "Tokrie Super Admin (Demo)",
    email: "superadmin@tokrie.local",
    phone: "9000010001",
    staffRoleKey: "super_admin",
  },
  {
    name: "Tokrie Admin (Demo)",
    email: "admin@tokrie.local",
    phone: "9000010002",
    staffRoleKey: "admin",
  },
  {
    name: "Tokrie Operations Manager (Demo)",
    email: "ops@tokrie.local",
    phone: "9000010003",
    staffRoleKey: "operations_manager",
  },
  {
    name: "Demo Customer One",
    email: "customer1@tokrie.local",
    phone: "9000020001",
    staffRoleKey: null,
    address: {
      label: "Home (Demo)",
      fullName: "Demo Customer One",
      phone: "9000020001",
      line1: "Sample House 12, Main Road (Demo)",
      line2: "Near Market Square",
      landmark: "Demo Landmark",
      city: "Ramgarh",
      district: "Ramgarh",
      state: "Jharkhand",
      pincode: "829122",
    },
  },
  {
    name: "Demo Customer Two",
    email: "customer2@tokrie.local",
    phone: "9000020002",
    staffRoleKey: null,
    address: {
      label: "Office (Demo)",
      fullName: "Demo Customer Two",
      phone: "9000020002",
      line1: "Sample Shop 4, Station Road (Demo)",
      line2: null,
      landmark: "Demo Chowk",
      city: "Ramgarh",
      district: "Ramgarh",
      state: "Jharkhand",
      pincode: "829122",
    },
  },
] as const;

export async function seedUsers(
  localityIds: Map<string, string>,
): Promise<SeedCredential[]> {
  const sharedPassword =
    env.SEED_ADMIN_PASSWORD ??
    `Tokrie#${randomBytes(6).toString("base64url")}`;

  const roleRows = await db.select({ id: roles.id, key: roles.key }).from(roles);
  const roleIdByKey = new Map(roleRows.map((r) => [r.key, r.id]));

  const credentials: SeedCredential[] = [];

  for (const spec of DEMO_USERS) {
    const [existingUser] = await db
      .select({ id: userTable.id })
      .from(userTable)
      .where(eq(userTable.email, spec.email))
      .limit(1);

    let userId: string;
    let created = false;

    if (existingUser) {
      userId = existingUser.id;
    } else {
      const res = await auth.api.signUpEmail({
        body: {
          name: spec.name,
          email: spec.email,
          password: sharedPassword,
          phone: spec.phone,
        },
      });
      userId = res.user.id;
      created = true;
    }

    if (spec.staffRoleKey) {
      const roleId = roleIdByKey.get(spec.staffRoleKey);
      if (!roleId) {
        throw new Error(`Role ${spec.staffRoleKey} must be seeded before users.`);
      }
      await db
        .insert(staffMembers)
        .values({
          userId,
          roleId,
          isActive: true,
        })
        .onConflictDoNothing({ target: staffMembers.userId });
    }

    if ("address" in spec && spec.address) {
      const existingAddr = await db
        .select({ id: userAddresses.id })
        .from(userAddresses)
        .where(eq(userAddresses.userId, userId))
        .limit(1);

      if (existingAddr.length === 0) {
        await db.insert(userAddresses).values({
          userId,
          label: spec.address.label,
          fullName: spec.address.fullName,
          phone: spec.address.phone,
          line1: spec.address.line1,
          line2: spec.address.line2,
          landmark: spec.address.landmark,
          city: spec.address.city,
          district: spec.address.district,
          state: spec.address.state,
          pincode: spec.address.pincode,
          localityId: localityIds.get("ramgarh-block") ?? null,
          isDefault: true,
        });
      }
    }

    credentials.push({
      email: spec.email,
      password: created ? sharedPassword : "(already existed)",
      role: spec.staffRoleKey ?? "customer",
      created,
    });
  }

  return credentials;
}

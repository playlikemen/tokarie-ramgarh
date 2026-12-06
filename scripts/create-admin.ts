import "../src/server/db/seed/load-env";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

import { eq } from "drizzle-orm";
import { auth } from "@/server/auth/auth";
import { db, pgClient } from "@/server/db/client";
import { user as userTable } from "@/server/db/schema/auth";
import { roles, staffMembers } from "@/server/db/schema/rbac";
import { syncRbacDefaults } from "@/server/rbac/sync";

function readArg(flag: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === flag && i + 1 < args.length) {
      return args[i + 1];
    }
    if (arg?.startsWith(`${flag}=`)) {
      return arg.slice(flag.length + 1);
    }
  }
  return undefined;
}

async function promptForMissing(label: string): Promise<string> {
  const rl = createInterface({ input, output });
  try {
    const answer = await rl.question(`${label}: `);
    return answer.trim();
  } finally {
    rl.close();
  }
}

async function main() {
  const emailArg = readArg("--email");
  const roleKey = readArg("--role") ?? "super_admin";
  const nameArg = readArg("--name");
  let passwordArg = readArg("--password");

  if (!emailArg || !emailArg.includes("@")) {
    throw new Error(
      "Usage: pnpm admin:create --email <email> --role <super_admin|admin|operations_manager>",
    );
  }

  const email = emailArg.trim().toLowerCase();

  await syncRbacDefaults(db);

  const [targetRole] = await db
    .select({ id: roles.id, key: roles.key, name: roles.name })
    .from(roles)
    .where(eq(roles.key, roleKey))
    .limit(1);

  if (!targetRole) {
    throw new Error(`Unknown role key: ${roleKey}`);
  }

  const [existingUser] = await db
    .select({ id: userTable.id, email: userTable.email, name: userTable.name })
    .from(userTable)
    .where(eq(userTable.email, email))
    .limit(1);

  let userId: string;
  if (existingUser) {
    userId = existingUser.id;
    console.info(`Found existing user ${existingUser.email}; assigning role ${targetRole.key}.`);
  } else {
    const name =
      nameArg?.trim() ||
      (await promptForMissing("Full name (default: Store Admin)")) ||
      "Store Admin";
    if (!passwordArg) {
      passwordArg = await promptForMissing("Password (min 8 chars)");
    }
    if (!passwordArg || passwordArg.length < 8) {
      throw new Error("Password must be at least 8 characters.");
    }

    const res = await auth.api.signUpEmail({
      body: {
        name,
        email,
        password: passwordArg,
      },
    });
    userId = res.user.id;
    console.info(`Created user ${email}.`);
  }

  await db
    .insert(staffMembers)
    .values({
      userId,
      roleId: targetRole.id,
      isActive: true,
    })
    .onConflictDoUpdate({
      target: staffMembers.userId,
      set: {
        roleId: targetRole.id,
        isActive: true,
        updatedAt: new Date(),
      },
    });

  console.info(
    `Assigned active staff role "${targetRole.key}" (${targetRole.name}) to ${email}.`,
  );
}

main()
  .catch((error) => {
    console.error("admin:create failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pgClient.end({ timeout: 5 });
  });

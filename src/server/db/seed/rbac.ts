import "server-only";
import type { DbOrTx } from "@/server/db/client";
import { syncRbacDefaults } from "@/server/rbac/sync";

export async function seedRbac(db: DbOrTx): Promise<void> {
  await syncRbacDefaults(db);
}

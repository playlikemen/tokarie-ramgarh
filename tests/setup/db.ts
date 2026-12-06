import path from "node:path";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db, pgClient } from "@/server/db/client";

let migrated = false;

export async function ensureTestDbMigrated(): Promise<void> {
  if (!process.env.TEST_DATABASE_URL) {
    throw new Error("TEST_DATABASE_URL must be set to run integration tests.");
  }
  if (migrated) return;
  await migrate(db, {
    migrationsFolder: path.resolve(process.cwd(), "src/server/db/migrations"),
  });
  migrated = true;
}

export async function truncateAllTables(): Promise<void> {
  const rows = await db.execute<{ tablename: string }>(sql`
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename <> '__drizzle_migrations'
  `);

  const tableNames = rows.map((r) => `"${r.tablename.replace(/"/g, '""')}"`);
  if (tableNames.length === 0) return;

  await db.execute(
    sql.raw(`TRUNCATE TABLE ${tableNames.join(", ")} RESTART IDENTITY CASCADE`),
  );
}

export async function closeTestDb(): Promise<void> {
  await pgClient.end({ timeout: 5 });
}

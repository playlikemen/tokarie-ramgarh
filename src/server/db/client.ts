import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/env";
import * as schema from "./schema";

type GlobalWithDb = typeof globalThis & {
  __tokriePgClient?: postgres.Sql;
};

const globalForDb = globalThis as GlobalWithDb;

function createPgClient() {
  return postgres(env.DATABASE_URL, {
    max: env.NODE_ENV === "production" ? 10 : 5,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false,
  });
}

export const pgClient: postgres.Sql =
  env.NODE_ENV === "production"
    ? createPgClient()
    : (globalForDb.__tokriePgClient ??= createPgClient());

export const db: PostgresJsDatabase<typeof schema> = drizzle(pgClient, {
  schema,
});

export type Database = typeof db;
export type DbTransaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type DbOrTx = Database | DbTransaction;

import "server-only";
import { neon, neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle as drizzleNeonHttp } from "drizzle-orm/neon-http";
import { drizzle as drizzleNeonWs } from "drizzle-orm/neon-serverless";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "@/env";
import * as schema from "./schema";

type DrizzleDb = PostgresJsDatabase<typeof schema>;

/**
 * Database access has two runtimes:
 *
 * - Node.js (dev, tests, scripts, Node hosting): one pooled `postgres` client.
 * - Cloudflare Workers (OpenNext): sockets can't be shared between requests and
 *   the `postgres` driver's TLS upgrade fails on workerd, so queries go over
 *   Neon's stateless HTTP driver, and each `db.transaction()` opens a
 *   short-lived WebSocket pool that is closed when the transaction ends.
 *
 * The query-builder API is the same for all three drivers, so services keep
 * using `db` unchanged.
 */
const isWorkers =
  typeof navigator !== "undefined" &&
  navigator.userAgent === "Cloudflare-Workers";

type GlobalWithDb = typeof globalThis & {
  __tokriePg?: { client: postgres.Sql; db: DrizzleDb };
};

const globalForDb = globalThis as GlobalWithDb;

function getNodeDb(): { client: postgres.Sql; db: DrizzleDb } {
  if (!globalForDb.__tokriePg) {
    const client = postgres(env.DATABASE_URL, {
      max: env.NODE_ENV === "production" ? 10 : 5,
      idle_timeout: 20,
      connect_timeout: 10,
      prepare: false,
    });
    globalForDb.__tokriePg = { client, db: drizzle(client, { schema }) };
  }
  return globalForDb.__tokriePg;
}

const QUERY_TIMEOUT_MS = 8_000;
const MAX_READ_ATTEMPTS = 3;

function isReadOnlyQuery(body: RequestInit["body"]): boolean {
  if (typeof body !== "string") return false;
  try {
    const parsed: unknown = JSON.parse(body);
    const query =
      typeof parsed === "object" && parsed !== null && "query" in parsed
        ? (parsed as { query: unknown }).query
        : undefined;
    return typeof query === "string" && /^\s*(select|with)\b/i.test(query);
  } catch {
    return false;
  }
}

/**
 * Neon HTTP fetch with a per-attempt timeout. Occasionally a subrequest from a
 * Worker to Neon stalls with no response; without a timeout the whole page
 * render waits on it. Read-only queries are retried; writes are not, because
 * a timed-out write may still have committed.
 */
function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

function isSubrequestLimitError(error: unknown): boolean {
  return /too many subrequests/i.test(errorMessage(error));
}

async function neonFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const attempts = isReadOnlyQuery(init?.body) ? MAX_READ_ATTEMPTS : 1;
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      return await fetch(input, {
        ...init,
        signal: AbortSignal.timeout(QUERY_TIMEOUT_MS),
      });
    } catch (error) {
      lastError = error;
      console.warn("[db] neon http attempt failed", {
        attempt,
        attempts,
        error: error instanceof Error ? error.name : "unknown",
        message: errorMessage(error),
      });
      // Retrying cannot succeed once the Worker has exhausted its subrequest
      // budget, and each extra fetch makes the next query more likely to fail.
      if (isSubrequestLimitError(error)) {
        throw error;
      }
    }
  }
  throw lastError;
}

let workersHttpDb: DrizzleDb | undefined;

function getWorkersDb(): DrizzleDb {
  if (!workersHttpDb) {
    neonConfig.fetchFunction = neonFetch;
    // The HTTP driver has the same query-builder surface as postgres-js.
    workersHttpDb = drizzleNeonHttp(neon(env.DATABASE_URL), {
      schema,
    }) as unknown as DrizzleDb;
  }
  return workersHttpDb;
}

/** Runs a transaction on Workers over a WebSocket pool scoped to this call. */
const workersTransaction: DrizzleDb["transaction"] = async (
  transaction,
  config,
) => {
  const pool = new Pool({ connectionString: env.DATABASE_URL });
  try {
    const wsDb = drizzleNeonWs(pool, { schema }) as unknown as DrizzleDb;
    return await wsDb.transaction(transaction, config);
  } finally {
    await pool.end().catch(() => {});
  }
};

function createDbProxy(): DrizzleDb {
  return new Proxy({} as DrizzleDb, {
    get(_target, property) {
      if (isWorkers && property === "transaction") {
        return workersTransaction;
      }
      const target = isWorkers ? getWorkersDb() : getNodeDb().db;
      const value: unknown = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

/** Raw `postgres` client (Node.js only: scripts, seed, tests). */
export const pgClient: postgres.Sql = new Proxy(
  function proxyTarget() {} as unknown as postgres.Sql,
  {
    apply(_target, thisArg, args: unknown[]) {
      return Reflect.apply(
        getNodeDb().client as unknown as (...a: unknown[]) => unknown,
        thisArg,
        args,
      );
    },
    get(_target, property) {
      const client = getNodeDb().client;
      const value: unknown = Reflect.get(client, property, client);
      return typeof value === "function" ? value.bind(client) : value;
    },
  },
);

export const db: DrizzleDb = createDbProxy();

export type Database = DrizzleDb;
export type DbTransaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type DbOrTx = Database | DbTransaction;

import "./load-env";
import "server-only";

import { db, pgClient } from "@/server/db/client";
import { seedCategories } from "./categories";
import { seedLocalities } from "./localities";
import { seedMarketing } from "./marketing";
import { seedOrders } from "./orders";
import { seedProducts } from "./products";
import { seedRbac } from "./rbac";
import { seedSellers } from "./sellers";
import { seedSettingsAndPages } from "./settings";
import { type SeedCredential, seedUsers } from "./users";

export interface RunSeedOptions {
  rbacOnly?: boolean;
  forceDemo?: boolean;
  silent?: boolean;
}

export async function runSeed(
  options: RunSeedOptions = {},
): Promise<{ credentials: SeedCredential[] }> {
  const rbacOnly = Boolean(options.rbacOnly);
  const forceDemo = Boolean(options.forceDemo);

  if (process.env.NODE_ENV === "production" && !rbacOnly && !forceDemo) {
    throw new Error(
      "Refusing to seed demo data in NODE_ENV=production. Pass --rbac-only for production RBAC bootstrap, or --force-demo to override.",
    );
  }

  await seedRbac(db);
  await seedSettingsAndPages(db);

  if (rbacOnly) {
    if (!options.silent) {
      console.info("Seed completed (--rbac-only): RBAC and default settings synced.");
    }
    return { credentials: [] };
  }

  const categoryIds = await seedCategories(db);
  const localityIds = await seedLocalities(db);
  const sellerIds = await seedSellers(db, localityIds);
  const productIds = await seedProducts(db, categoryIds, sellerIds);
  await seedMarketing(db, productIds);
  const credentials = await seedUsers(localityIds);
  await seedOrders();

  if (!options.silent) {
    console.info("Seed completed successfully. Demo accounts:");
    for (const c of credentials) {
      console.info(`  - ${c.email} [${c.role}] password=${c.password}`);
    }
  }

  return { credentials };
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const rbacOnly = args.has("--rbac-only");
  const forceDemo = args.has("--force-demo");

  try {
    await runSeed({ rbacOnly, forceDemo });
  } finally {
    await pgClient.end({ timeout: 5 });
  }
}

const isCliEntry =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.includes("seed/index");

if (isCliEntry) {
  main().catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  });
}

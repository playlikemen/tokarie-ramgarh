import { execFileSync } from "node:child_process";
import postgres from "postgres";

const DATABASE_URL =
  process.env.DATABASE_URL ?? "postgres://postgres:postgres@/tokrie?host=/tmp";

export function createE2eSql() {
  return postgres(DATABASE_URL, { max: 2, idle_timeout: 5 });
}

export async function ensureE2eAdminAccount(opts: {
  email: string;
  password: string;
  name: string;
}) {
  execFileSync(
    "pnpm",
    [
      "admin:create",
      "--email",
      opts.email,
      "--role",
      "super_admin",
      "--name",
      opts.name,
      "--password",
      opts.password,
    ],
    {
      env: {
        ...process.env,
        DATABASE_URL,
      },
      stdio: "pipe",
    },
  );
}

export async function ensureE2eDeliveryZone(pincode = "829122"): Promise<{
  created: boolean;
}> {
  const sql = createE2eSql();
  try {
    const existing = await sql<{ pincode: string }[]>`
      SELECT pincode FROM delivery_zones WHERE pincode = ${pincode} LIMIT 1
    `;
    if (existing.length > 0) {
      return { created: false };
    }
    await sql`
      INSERT INTO delivery_zones (
        pincode,
        is_serviceable,
        cod_available,
        eta_min_days,
        eta_max_days,
        shipping_fee_paise,
        notes
      ) VALUES (
        ${pincode},
        true,
        true,
        2,
        4,
        0,
        NULL
      )
      ON CONFLICT (pincode) DO NOTHING
    `;
    return { created: true };
  } finally {
    await sql.end({ timeout: 2 });
  }
}

export async function cleanupE2eDeliveryZone(pincode = "829122") {
  const sql = createE2eSql();
  try {
    await sql`
      DELETE FROM delivery_zones
      WHERE pincode = ${pincode}
        AND shipping_fee_paise = 0
        AND eta_min_days = 2
        AND eta_max_days = 4
        AND notes IS NULL
    `;
  } finally {
    await sql.end({ timeout: 2 });
  }
}

export async function getInStockProductSlug(): Promise<string> {
  const sql = createE2eSql();
  try {
    const rows = await sql<{ slug: string }[]>`
      SELECT p.slug
      FROM products p
      JOIN product_variants pv ON pv.product_id = p.id
      JOIN inventory i ON i.variant_id = pv.id
      WHERE p.status = 'active'
        AND pv.is_active = true
        AND (i.on_hand - i.reserved) >= 3
      ORDER BY p.is_featured DESC, p.created_at ASC
      LIMIT 1
    `;
    if (rows[0]?.slug) return rows[0].slug;
    throw new Error("No active in-stock seeded product available for E2E.");
  } finally {
    await sql.end({ timeout: 2 });
  }
}

export async function restockVariantOnHand(skuPrefix: string, targetOnHand = 25) {
  const sql = createE2eSql();
  try {
    await sql`
      UPDATE inventory i
      SET on_hand = GREATEST(i.on_hand, ${targetOnHand}), updated_at = NOW()
      FROM product_variants pv
      WHERE pv.id = i.variant_id AND pv.sku LIKE ${skuPrefix + "%"}
    `;
  } finally {
    await sql.end({ timeout: 2 });
  }
}

export async function archiveE2eProductBySlug(slug: string) {
  const sql = createE2eSql();
  try {
    await sql`
      UPDATE products SET status = 'archived', updated_at = NOW()
      WHERE slug = ${slug}
    `;
  } finally {
    await sql.end({ timeout: 2 });
  }
}

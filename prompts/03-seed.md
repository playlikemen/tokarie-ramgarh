# Phase 03 — Seed data and admin bootstrap

## Read
`docs/08-seed-data.md` (follow every honesty rule), `docs/02-database-schema.md`, `docs/06-admin-rbac.md`.

## Tasks
1. `src/server/db/seed/` split by step (`rbac.ts`, `settings.ts`, `categories.ts`, `localities.ts`, `sellers.ts`, `products.ts`, `marketing.ts`, `users.ts`) and `index.ts` runner with flags `--rbac-only`, `--force-demo`, and a production guard.
2. Idempotent upserts by slug/key. Every demo row `is_demo = true` and "(Demo)" suffix where the doc says.
3. Products: about 36, realistic Indian product types for each category (generic, e.g. "Mango Pickle 500 g", "Hand-woven Bamboo Tokri"), honest descriptions with no origin claims, 1–3 variants, inventory in in-stock / low / out states, placeholder images with descriptive alt text, `min_price_paise` / `max_mrp_paise` set.
4. Users: super admin, admin, ops, two customers with addresses. Passwords from `SEED_ADMIN_PASSWORD` or random, printed once. Create via Better Auth server API so hashes are valid.
5. Orders are **not** seeded here (Phase 07 adds them through real services). Leave a clear hook `seedOrders()` that throws "added in phase 07".
6. `scripts/create-admin.ts` per the doc.
7. Integration test: seed runs twice without duplicates. RBAC seeded mapping matches `docs/06-admin-rbac.md`.

## Done when
`pnpm db:seed` on an empty DB prints credentials and you can sign in as each role via the API. Running it again changes nothing. `/verify` passes.

## Don't
Invent real business names, real block/village names, PIN codes, reviews or testimonials.

# 08 — Seed Data & Demo-Content Policy

## Non-negotiable honesty rules

1. **Never invent real Ramgarh businesses, people, endorsements, testimonials or reviews.**
2. Every demo row has `is_demo = true` (sellers, products, localities, testimonials) and
   demo names are obviously fictional with a "(Demo)" suffix in admin, e.g.
   `Sample Pickle Kitchen (Demo)`. Storefront shows a small `Demo` badge on demo
   sellers/products when `NEXT_PUBLIC_SHOW_DEMO_BADGES` is not `false`.
3. Product origin (`origin_locality_id`) is **not** set on demo products. Origin labels
   render only when a real admin sets them.
4. Localities: seed only `Ramgarh` district as the root plus **placeholder** child rows
   named `Demo Block A`, `Demo Block B`, `Demo Town` with `is_demo = true` and empty
   pincodes. The client fills real blocks/villages/PINs via `/admin/localities`.
   (Do not hardcode block names or PIN codes from memory — they must be verified by the
   client.)
5. Delivery zones: seed none. Set `settings.delivery.allowAllPincodesInDev = true` in
   development only, so the PIN checker treats any valid PIN as serviceable in dev. In
   production, an empty `delivery_zones` table means "not yet delivering" and checkout
   blocks with a clear message.
6. **No seeded reviews.** Ratings start at 0. Reviews appear only from real customers.
7. Testimonials: seed 3 rows with `is_demo = true`, body clearly marked
   "Sample testimonial — replace before launch". Homepage hides the testimonials section
   in production when only demo rows exist.
8. Images: on-brand placeholder SVGs from `public/images/placeholders/` with
   `is_placeholder = true` and alt text describing the product type, not a fake photo.

## Seed script — `src/server/db/seed/index.ts` (`pnpm db:seed`)

Idempotent (upsert by slug/key). Refuses to run when `NODE_ENV=production` unless
`--force-demo` is passed. Order:

1. Permissions + roles + role_permissions (also safe to run in prod: `--rbac-only`).
2. Store settings (store, announcement, homepage sections, delivery, social) and
   content pages with placeholder copy marked `[[REPLACE BEFORE LAUNCH]]`.
3. Categories (the 9 from the brief) + 2–4 sensible subcategories each (e.g. Food and
   Groceries → Spices & Masalas, Pickles & Chutneys, Grains & Pulses, Honey & Sweeteners).
4. Localities (rule 4).
5. 6 demo sellers across categories, statuses mixed (4 verified, 1 unverified, 1 inactive).
6. ~36 demo products (4 per category), each with 1–3 variants, inventory spread to exercise
   states: in stock, low stock (≤ threshold), out of stock; some featured/bestseller;
   some with MRP > price.
7. Banners (hero + 1 promo) using placeholder art; 1 seasonal collection.
8. Coupons: `WELCOME10` (10% first order, cap ₹100), `FLAT50` (₹50 off ≥ ₹499),
   `EXPIRED5` (expired, for testing).
9. Users (password from `SEED_ADMIN_PASSWORD` or a printed random one):
   `superadmin@tokrie.local`, `admin@tokrie.local`, `ops@tokrie.local`,
   `customer1@tokrie.local`, `customer2@tokrie.local` (+ addresses). Print credentials
   to stdout once.
10. Orders for customers through the **real services** (`placeOrder`, status transitions)
    so history, inventory movements and payments are consistent: one in each of placed,
    confirmed, packed, shipped (with courier + tracking), delivered, cancelled,
    return_requested. COD only (no fake Razorpay captures).

## `scripts/create-admin.ts` (`pnpm admin:create --email x --role super_admin`)

Creates or promotes a user to staff with the given role; prompts for password if the user
does not exist. This is the production path for the first admin.

## Replacing demo content (for the client — copy into README)

1. `/admin/localities` → add real blocks/towns/villages + PINs; delete demo localities.
2. `/admin/localities` → Delivery zones tab → add serviceable PINs, COD flag, ETA, fee.
3. `/admin/sellers` → add real sellers, verify them after checking documents.
4. `/admin/products` → add real products with real photos; set origin only when confirmed.
5. Run `pnpm tsx scripts/purge-demo.ts` (build it) → deletes all `is_demo` rows that have
   no real orders; archives the rest.
6. `/admin/content` → replace every `[[REPLACE BEFORE LAUNCH]]` block (a dashboard
   warning lists remaining ones).

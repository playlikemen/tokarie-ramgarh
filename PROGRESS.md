# PROGRESS — Tokrie Ramghar

Agents: update this file at the end of every phase. Tick only what you verified by running
it. Record anything skipped or broken under "Notes" — never hide it.

## Phases

- [x] Scaffold — Next.js 16.5, TS, Tailwind v4, deps installed, folder skeleton, docs, prompts
- [x] 00 Kickoff
- [ ] 01 Foundation
- [ ] 02 Design system
- [ ] 03 Seed
- [ ] 04 Storefront home + nav
- [ ] 05 Catalog + search
- [ ] 06 PDP, sellers, local discovery
- [ ] 07 Cart, checkout, payments
- [ ] 08 Account, tracking, notifications
- [ ] 09 Admin shell + dashboard
- [ ] 10 Admin catalog + inventory
- [ ] 11 Admin orders, customers, coupons, reviews
- [ ] 12 Admin sellers, content, settings, staff, roles, audit
- [ ] 13 SEO, performance, accessibility
- [ ] 14 Tests + security review
- [ ] 15 Docs + launch prep

## Acceptance criteria (from brief §19)

- [ ] 1 Customer can register and log in
- [ ] 2 Browse products and categories
- [ ] 3 Search and filters return real matches
- [ ] 4 Complete product details
- [ ] 5 Add / update / remove cart items
- [ ] 6 Checkout with an enabled payment method
- [ ] 7 Order created correctly
- [ ] 8 Payment status recorded and verified
- [ ] 9 Stock updated safely (concurrency test passes)
- [ ] 10 Order history
- [ ] 11 Tracking from real status history
- [ ] 12 Admin secure login
- [ ] 13 Admin create / edit / archive products
- [ ] 14 Admin manage categories and sellers
- [ ] 15 Admin manage orders + tracking status
- [ ] 16 Inventory changes reflected in storefront
- [ ] 17 Analytics from real DB records
- [ ] 18 Permissions enforced server-side (tests)
- [ ] 19 Mobile + desktop verified
- [ ] 20 No decorative / dead primary buttons

## Notes

- **Phase 00 (2026-12-06):**
  - Verified scaffold: `pnpm lint`, `pnpm typecheck`, and `pnpm build` pass.
  - Host glibc is `2.28` (`@next/swc-linux-x64-gnu` requires `GLIBC_2.29`), so updated `package.json` `dev` and `build` scripts to `next dev --webpack` and `next build --webpack`.
  - Audited `node_modules/next/dist/docs/` and updated `docs/01-architecture.md` for Next 16.5 APIs (`cacheComponents: true` + `partialPrefetching: true`, `"use cache"` / `cacheLife` / `cacheTag` / `updateTag` / 2-arg `revalidateTag`, `src/proxy.ts`, async `params` / `searchParams` / `cookies()` / `headers()`).
  - Added `docker-compose.yml` and `scripts/db-init/01-create-test-db.sql`. Note: `docker compose` / `podman` fails in this sandbox (`/run/user/1232` read-only), so initialized local PostgreSQL `10.23` in `.data/pg` (port 5432, `/tmp` socket) with `tokrie` and `tokrie_test` DBs verified via `psql` and `postgres-js`. Note PG 10.23 lacks `GENERATED ALWAYS AS` (PG 12+) and `websearch_to_tsquery` (PG 11+) — Phase 01/05 will use trigger-maintained `search_vector` + `plainto_tsquery` so migrations & search work on both PG 10 and PG 16.
  - Created `.env.local` (gitignored) with generated `BETTER_AUTH_SECRET`, `CRON_SECRET`, and local Unix-socket DB URLs.
  - Wrote kickoff plan artifact (`phase-00-plan.md`) with skeleton gaps, risks, doc conflicts, and client questions.

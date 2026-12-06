# PROGRESS — Tokrie Ramghar

Agents: update this file at the end of every phase. Tick only what you verified by running
it. Record anything skipped or broken under "Notes" — never hide it.

## Phases

- [x] Scaffold — Next.js 16.5, TS, Tailwind v4, deps installed, folder skeleton, docs, prompts
- [x] 00 Kickoff
- [x] 01 Foundation
- [x] 02 Design system
- [x] 03 Seed
- [x] 04 Storefront home + nav
- [x] 05 Catalog + search
- [x] 06 PDP, sellers, local discovery
- [x] 07 Cart, checkout, payments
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
- [x] 2 Browse products and categories (`listProducts`, `/shop`, `/categories`, `/categories/[slug]` verified via `search-catalog.test.ts` + HTTP 200 checks)
- [x] 3 Search and filters return real matches (`searchCatalog`, `getSearchSuggestions`, `/search`, `/api/search/suggest` verified via `catalog-filters.test.ts` + `search-catalog.test.ts` + HTTP 200 checks)
- [x] 4 Complete product details (`getProductDetailBySlug`, `/products/[slug]`, variants, PIN checker, reviews, Add to Cart & Buy Now verified via `pdp-discovery.test.ts` + Chromium inspection)
- [x] 5 Add / update / remove cart items (`cart.ts`, guest `tr_cart` merge, `/cart`, live badge verified via `checkout-orders.test.ts` + HTTP 200)
- [x] 6 Checkout with an enabled payment method (`/checkout`, COD + gated Razorpay Checkout verified via `checkout-orders.test.ts`)
- [x] 7 Order created correctly (`placeOrder`, idempotency, snapshots, history verified via `checkout-orders.test.ts` & 7 seeded orders)
- [x] 8 Payment status recorded and verified (Razorpay timing-safe HMAC, webhook dedupe, amount mismatch guard, COD paid-on-delivery verified via `checkout-orders.test.ts`)
- [x] 9 Stock updated safely (concurrency test passes) (10 parallel orders for last unit -> 1 succeeds, 9 rejected via `checkout-orders.test.ts`)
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
- **Phase 01 (2026-12-06):**
  - Added `@t3-oss/env-nextjs` validation (`src/env.ts`) and derived integration feature flags (`src/server/config.ts`). Installed `server-only` (`0.0.1`).
  - Added typed error/result layer (`src/lib/action-result.ts`, `src/server/errors.ts`, `src/server/action.ts`), redacting structured logger (`src/server/log.ts`), rate limiter with Upstash REST + dev memory fallback (`src/server/rate-limit.ts`), audit logger (`src/server/services/audit.ts`, `src/server/audit.ts`), and client utils (`src/lib/money.ts`, `src/lib/slug.ts`, `src/lib/utils.ts`).
  - Configured Drizzle (`drizzle.config.ts`, `src/server/db/client.ts`) and full 42-table PostgreSQL schema across `src/server/db/schema/*.ts`. Generated and applied migrations `0000_extensions.sql`, `0001_initial_schema.sql`, and `0002_products_search_trigger.sql` cleanly on both `tokrie` and `tokrie_test`.
  - Configured Better Auth (`src/server/auth/auth.ts`, `src/app/api/auth/[...all]/route.ts`, `src/lib/auth-client.ts`), RBAC permissions & `can()`/`assertCan()`/`syncRbacDefaults()` (`src/server/rbac/*`), request-cached guards (`src/server/auth/guards.ts`), and `src/proxy.ts`.
  - Configured Vitest (`vitest.config.mts`, `tests/setup/env.ts`, `tests/setup/db.ts`) and verified 4 test files / 7 tests (`money`, `slug`, `rbac`, `auth-rbac` integration against `tokrie_test`), plus `pnpm lint`, `pnpm typecheck`, and `pnpm build` passing.
- **Phase 02 (2026-12-06):**
  - Replaced `src/app/globals.css` with Tailwind v4 `@theme` Tokrie tokens (forest/cream/beige/terracotta/ink), typography scale, radii, shadows, focus ring, reduced-motion, and print styles.
  - Configured `Young_Serif` + `Mukta` (latin + devanagari) and root metadata + `TooltipProvider` + `Toaster` in `src/app/layout.tsx`.
  - Initialized shadcn Radix primitives (`src/components/ui/*`) and restyled all 21 components to Tokrie tokens (removed dark mode, neutral/zinc defaults, and backdrop-blur glassmorphism; enforced 44px touch targets and `loading` state on `Button`).
  - Added 8 on-brand placeholder SVGs in `public/images/placeholders/`, `TokriPattern`, `Logo`, and all shared components (`Price`, `StatusBadge`, `Rating`, `QuantityStepper`, `EmptyState`, `ErrorState`, `Skeletons`, `Pagination`, `Breadcrumbs`, `SectionHeader`, `Field`).
  - Built layout shells (`(store)/layout.tsx`, `(auth)/layout.tsx`, `account/layout.tsx`, `admin/layout.tsx` + `AdminShell` filtered by permissions, wrapped in `<Suspense>` for Cache Components), root `not-found.tsx`/`error.tsx`/`global-error.tsx`, and dev-only `/dev/styleguide` (verified 200 in dev, 404 in prod build, AA contrast verified).
  - `pnpm lint && pnpm typecheck && pnpm test && pnpm build` passed. Browser screenshot check deferred to Playwright setup.
- **Phase 03 (2026-12-06):**
  - Built modular idempotent seed (`src/server/db/seed/rbac.ts`, `settings.ts`, `categories.ts`, `localities.ts`, `sellers.ts`, `products.ts`, `marketing.ts`, `users.ts`, `orders.ts` stub, `index.ts`) supporting `--rbac-only`, `--force-demo`, and `NODE_ENV=production` safety guard.
  - Seeded 9 categories + 26 subcategories, 4 localities (Ramgarh District root + 3 demo placeholders, zero invented PINs/blocks), 6 demo sellers, 36 demo products across in-stock / low-stock / out-of-stock states with `originLocalityId = null`, 2 banners, 1 seasonal collection, 3 coupons (`WELCOME10`, `FLAT50`, `EXPIRED5`), 3 demo testimonials, 7 `[[REPLACE BEFORE LAUNCH]]` content pages, and 5 Better Auth user accounts (`superadmin`, `admin`, `ops`, `customer1`, `customer2`).
  - Added `scripts/create-admin.ts` (`pnpm admin:create --email ... --role ...`) and updated `package.json` `db:seed` / `admin:create` scripts to pass `--conditions=react-server`.
  - Verified `pnpm db:seed` twice (idempotent), `--rbac-only`, production guard, and `tests/integration/seed.test.ts` (5 test files / 8 tests passed), plus `pnpm lint && pnpm typecheck && pnpm build`.
- **Phase 04 (2026-12-06):**
  - Added zod-validated cached read services (`src/server/validators/settings.ts`, `newsletter.ts`, `src/server/services/settings.ts`, `catalog.ts`, `sellers.ts`, `collections.ts`, `testimonials.ts`) using Next 16 `"use cache"` + `cacheLife` + `cacheTag`.
  - Built storefront chrome & components (`AnnouncementBar` with cookie dismiss, `SiteHeader` with DB category popover & `<Suspense>` session awareness, `MobileBottomNav`, `Footer` with real `subscribeNewsletter` action, `ProductCard`, `CategoryTile`, `SellerCard`, `LocalityChip`, `MadeInRamgarhBand`).
  - Replaced scaffold `src/app/page.tsx` with `src/app/(store)/page.tsx` rendering settings-driven sections (asymmetric hero, categories, featured, bestsellers, newest, Made in Ramgarh, seller spotlight, seasonal collection, why-tokrie, testimonials hidden in prod when demo-only, newsletter) + `loading.tsx`.
  - Unbuilt routes (`/shop`, `/categories`, `/sellers`, `/search`, `/cart`, `/wishlist`, `/account`) are not linked yet (in-page anchors used temporarily so zero dead links exist; `ProductCard` wishlist/add-to-cart props remain off until Phases 06/07).
  - Verified `pnpm lint && pnpm typecheck && pnpm test && pnpm build` (PPR `◐ /`) and live HTTP render check (`status: 200`). Browser Lighthouse/viewport screenshots deferred until Playwright/Chromium check.
- **Phase 05 (2026-12-06):**
  - Implemented `src/lib/catalog-filters.ts` (Zod URL filter parsing, sorting options, canonical href builder).
  - Implemented `listProducts` and `getCategoryBySlug` in `src/server/services/catalog.ts` (category + descendants, price, inStock, seller, rating, discount, locality, FTS + `pg_trgm` fallback, sorting, pagination, facet counts) and `getSearchSuggestions` / `searchCatalog` (with `didYouMean`) in `src/server/services/search.ts`.
  - Built `/api/search/suggest`, `SearchCommand` modal, `FilterSidebar` / `FilterDrawer` / `SortSelect` / `ActiveFilterChips`, `CatalogListingView`, `/shop`, `/categories`, `/categories/[slug]`, and `/search`, and wired live navigation links in header, mobile bottom nav, footer, announcement bar, category tiles, and home page.
  - Verified `tests/unit/catalog-filters.test.ts` and `tests/integration/search-catalog.test.ts` (7 test files / 11 tests passed), `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, and HTTP 200 checks on `/shop`, `/categories`, `/categories/food-and-groceries`, `/search?q=bamboo`, and `/api/search/suggest?q=man`.
- **Phase 06 (2026-12-06):**
  - Built Phase 06 services (`src/server/services/pdp.ts`, `wishlist.ts`, `reviews.ts`, `pincode.ts`, `localities.ts`, `content.ts`, plus `listActiveSellers` / `getSellerDetailBySlug` / `createSellerSubmission` in `sellers.ts`), validators (`pincode.ts`, `wishlist.ts`, `reviews.ts`, `seller-submission.ts`, `contact.ts`), and Server Actions (`pincode.ts`, `wishlist.ts`, `reviews.ts`, `sell-with-us.ts`, `contact.ts`).
  - Built `/products/[slug]` (`ProductGallery` with thumbnails/swipe/zoom/keyboard, variant selector, honest `PincodeChecker`, sanitised markdown via `react-markdown` + `rehype-sanitize`, specs, conditional origin label, verified-purchase review form -> moderation, related products, `RecentlyViewed`, `Product` + `BreadcrumbList` JSON-LD; Add-to-Cart/Buy-Now kept hidden until Phase 07).
  - Enabled wishlist heart toggles across `ProductCard` and `/wishlist`, built `/sellers`, `/sellers/[slug]` (inactive sellers 404), `/localities/[slug]`, `/sell-with-us`, and `(content)/*` pages (`/about`, `/faq`, `/shipping-policy`, `/return-policy`, `/privacy`, `/terms`, `/contact` with staff in-app notification). Updated header, mobile nav, footer ("Shop by locality" only for localities with products), and homepage links.
  - Verified `tests/integration/pdp-discovery.test.ts` (8 test files / 16 tests passed), `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, and live HTTP checks across all new routes (`200` on public pages, `307` -> `/login?next=%2Fwishlist` on `/wishlist`). Note: Acceptance criterion #4 stays unticked until Phase 07 enables Add to Cart / Buy Now on PDP, and `/login` route completes in Phase 08.
- **Phase 07 + Tailwind CSS / Responsive Fixes (2026-12-07):**
  - Built Phase 07 pricing & coupons engine (`src/server/services/coupons.ts`, `pricing.ts`), deadlock-safe atomic inventory (`src/server/services/inventory.ts`), cart & guest-merge (`src/server/services/cart.ts`, hooked into `src/server/auth/auth.ts`), addresses (`src/server/services/addresses.ts`), Razorpay signature/webhook/capture (`src/server/payments/razorpay.ts`), order status transitions (`src/server/services/order-status.ts`), checkout (`src/server/services/checkout.ts`), webhook/cron routes (`/api/payments/razorpay/webhook`, `/api/cron/expire-reservations`, `vercel.json`), and `seedOrders()`. Note: removed unused `next/navigation` import from `src/server/errors.ts` so CLI `pnpm db:seed` runs cleanly under `--conditions=react-server`, and passed `dbOrTx` into `getDeliverySettings` to prevent connection pool starvation during concurrent transactions.
  - Enabled `ProductCard` + PDP `Add to Cart` & `Buy Now`, live header cart count, `/cart`, `/checkout`, and `/checkout/success`.
  - Diagnosed and fixed root-cause broken CSS: `@tailwindcss/postcss@4.3.3` + `postcss.config.mjs` was missing (so `--webpack` previously ignored `@import "tailwindcss"` and emitted zero utility classes). Also added missing `@theme inline` tokens in `src/app/globals.css` (`forest-600`, `ink-300/700/800`, `terracotta-50/700`, `danger`, `warning`, `info`), fixed mobile header horizontal overflow (`421px` -> `390px`/`360px` `scrollW === innerW`), replaced blank Radix `SortSelect` with a styled native `<select>` on `/shop`, fixed PDP 4:5 SVG gallery framing + zoom icon overlap, aligned Spotlight seller grid columns dynamically, fixed `ProductCard` `relative` `<Link>` parent for `next/image` `fill`, and added `allowedDevOrigins` in `next.config.ts`.
  - Verified `pnpm db:seed`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (10 files / 23 tests passed), `DATABASE_URL="postgres://postgres@/tokrie?host=/tmp" pnpm build` (offline sandbox note: `.env.production.local` points to external Neon DB which cannot be reached inside sandbox without bypass; local PG socket override succeeds cleanly), and live headless Chromium desktop (`1440px`) + mobile (`390px`, `360px`) layout/CSS checks across storefront routes. Only prefetch 404 observed is `/login?next=%2Fwishlist` (auth pages come in Phase 08).

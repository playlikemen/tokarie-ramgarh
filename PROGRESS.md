# PROGRESS — Ramgarh की Tokrie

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
- [x] 08 Account, tracking, notifications
- [x] 09 Admin shell + dashboard
- [x] 10 Admin catalog + inventory
- [x] 11 Admin orders, customers, coupons, reviews
- [x] 12 Admin sellers, content, settings, staff, roles, audit
- [x] 13 SEO, performance, accessibility
- [x] 14 Tests + security review
- [x] 15 Docs + launch prep

## Acceptance criteria (from brief §19)

- [x] 1 Customer can register and log in (`/register`, `/login`, `/forgot-password`, `/reset-password` verified via `auth-rbac.test.ts` + Playwright `storefront-checkout.spec.ts` Desktop & Mobile)
- [x] 2 Browse products and categories (`listProducts`, `/shop`, `/categories`, `/categories/[slug]` verified via `search-catalog.test.ts` + `a11y-seo.spec.ts` + live `agent-browser` screenshots)
- [x] 3 Search and filters return real matches (`searchCatalog`, `getSearchSuggestions`, `/search`, `/api/search/suggest` verified via `catalog-filters.test.ts`, `search-catalog.test.ts`, and `storefront-checkout.spec.ts`)
- [x] 4 Complete product details (`getProductDetailBySlug`, `/products/[slug]`, variants, PIN checker, reviews, Add to Cart & Buy Now verified via `pdp-discovery.test.ts`, `storefront-checkout.spec.ts`, and `a11y-seo.spec.ts`)
- [x] 5 Add / update / remove cart items (`cart.ts`, guest `tr_cart` merge, `/cart`, live badge verified via `checkout-orders.test.ts` + `storefront-checkout.spec.ts`)
- [x] 6 Checkout with an enabled payment method (`/checkout`, COD + gated Razorpay Checkout verified via `checkout-orders.test.ts` + `storefront-checkout.spec.ts`)
- [x] 7 Order created correctly (`placeOrder`, idempotency, snapshots, history verified via `checkout-orders.test.ts`, `storefront-checkout.spec.ts`, and `tokrie_smoke` fresh-DB lifecycle)
- [x] 8 Payment status recorded and verified (Razorpay timing-safe HMAC, webhook dedupe, amount mismatch guard, COD paid-on-delivery verified via `checkout-orders.test.ts` + `tokrie_smoke`)
- [x] 9 Stock updated safely (concurrency test passes) (10 parallel orders for last unit -> 1 succeeds, 9 rejected via `checkout-orders.test.ts`)
- [x] 10 Order history (`/account/orders`, `/account/orders/[id]`, `/account/orders/[id]/invoice` verified via `phase08-account-notifications.test.ts` + `storefront-checkout.spec.ts`)
- [x] 11 Tracking from real status history (`OrderTimeline`, `order_status_history` synced live from staff transitions verified via `phase08-account-notifications.test.ts` + `admin-workflows.spec.ts`)
- [x] 12 Admin secure login (`/login?next=/admin`, server-side `requireStaffPage` + Better Auth session verified via `auth-rbac.test.ts`, `admin-workflows.spec.ts`, and live `agent-browser` inspection)
- [x] 13 Admin create / edit / archive products (`/admin/products`, `/admin/products/new`, `/admin/products/[id]` verified via `phase09-10-admin-catalog.test.ts` + `admin-workflows.spec.ts` storefront visibility)
- [x] 14 Admin manage categories and sellers (`/admin/categories`, `/admin/sellers`, `/admin/sellers/[id]`, `/admin/submissions` verified via `phase09-10-admin-catalog.test.ts` + `phase12-admin-ops.test.ts`)
- [x] 15 Admin manage orders + tracking status (`/admin/orders`, `/admin/orders/[id]`, `/admin/orders/[id]/invoice`, CSV export verified via `phase11-admin-sales.test.ts` + `admin-workflows.spec.ts`)
- [x] 16 Inventory changes reflected in storefront (`inventory` reservation, adjust, movement ledger, low/OOS stock verified via `checkout-orders.test.ts` + `phase09-10-admin-catalog.test.ts`)
- [x] 17 Analytics from real DB records (`src/server/services/analytics.ts`, `/admin` Recharts + accessible table toggles verified via non-demo DB aggregates + live `/admin` Chromium check)
- [x] 18 Permissions enforced server-side (tests) (`assertCan`, `requireStaff`, customer ownership isolation, masked PII, Zod `.strict()` verified via `security.test.ts`, `security-validators.test.ts`, `phase11-admin-sales.test.ts`, `phase12-admin-ops.test.ts`)
- [x] 19 Mobile + desktop verified (Playwright `desktop-chrome` 1280x800 + `mobile-pixel-7`, `@axe-core/playwright` WCAG AA checks across 7 routes, plus `npx agent-browser` 1440px/390px visual & overflow checks)
- [x] 20 No decorative / dead primary buttons (verified across storefront, account, checkout, and admin routes during Phases 07–14 E2E + Chromium UI review)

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
- **2026-12-07 — Phase 08 (Customer Account, Order Tracking & Notifications)**:
  - Implemented `/login`, `/register`, `/forgot-password`, `/reset-password` (using Better Auth email+password, relative `?next=` sanitization via `sanitizeNextPath`, honest Resend degradation), and `/account` routes (`overview`, `profile`, `addresses`, `orders`, `orders/[id]`, printable `orders/[id]/invoice`, `notifications`).
  - Added `src/server/services/{account-orders,notifications}.ts`, `src/server/notifications/{email,messaging}.ts`, and in-app unread notification counter in the storefront header.
  - Verified in `tests/integration/phase08-account-notifications.test.ts` (4/4 passing): customer isolation (`notFound()` on other user's order), cancel request flow, saved addresses default switching, and notification queue/read state.
- **2026-12-07 — Phases 09 & 10 (Admin Shell, Analytics Dashboard, Catalog, Categories & Inventory)**:
  - Implemented permission-filtered `AdminShell` (`src/components/admin/admin-shell.tsx`), shared admin primitives (`StatCard`, `ChartCard`, `DataTable`, `FormSection`, `ConfirmDialog`, `ImageUploader`), magic-byte upload API (`POST /api/uploads` using `@vercel/blob` when configured + `public/uploads` dev fallback), and Recharts revenue/orders dashboard backed exclusively by real non-demo DB aggregates (`src/server/services/analytics.ts`).
  - Implemented `/admin/products` (+ `/new`, `/[id]`, bulk actions, variants, archive/restore/delete, `slug_redirects`), `/admin/categories`, and `/admin/inventory` (atomic `set`/`delta` stock adjustment + immutable movement ledger).
  - Verified in `tests/integration/phase09-10-admin-catalog.test.ts` (5/5 passing) and `admin-workflows.spec.ts` (creating active product visible in `/shop`).
- **2026-12-07 — Phase 11 (Admin Orders, CSV Export, Customers, Coupons & Reviews)**:
  - Implemented `/admin/orders`, `/admin/orders/[id]` (staff status transition machine, courier tracking, refunds, internal/delivery notes, `OrderTimeline`), printable `/admin/orders/[id]/invoice`, formula-injection-safe `GET /api/admin/orders/export` (`toSafeCsvCell`), `/admin/customers` (conditional PII masking gated by `customers.read_pii`, status suspend/reactivate with session revocation, admin password reset link generation), `/admin/coupons`, and `/admin/reviews` moderation updating product ratings.
  - Verified in `tests/integration/phase11-admin-sales.test.ts` (5/5 passing).
- **2026-12-07 — Phase 12 (Admin Sellers, Submissions, Localities & PINs, Content, Banners, Settings, Staff, Roles & Audit Logs)**:
  - Implemented `/admin/sellers`, `/admin/sellers/[id]`, `/admin/submissions` (atomic approval creating Seller + user notification), `/admin/localities` (hierarchy + `delivery_zones` CRUD + bulk PIN CSV import), `/admin/content` (CMS pages, homepage sections/announcements, seasonal collections, testimonials), `/admin/banners`, `/admin/settings`, `/admin/users`, `/admin/roles` (custom permission matrix preventing self-demotion), and `/admin/audit-logs`.
  - Verified in `tests/integration/phase12-admin-ops.test.ts` (5/5 passing).
- **2026-12-07 — Phase 13 (SEO, OpenGraph, Sitemap, Robots, CSP & WCAG AA Accessibility)**:
  - Added security headers + CSP in `next.config.ts`, static `src/app/opengraph-image.png` (1200×630 PNG — generated statically to avoid Next 16 webpack `next/og` `ImageResponse` export errors under `cacheComponents` and ensure full Cloudflare Workers compatibility), dynamic `src/app/sitemap.ts` (excluding `is_demo` records in production), `src/app/robots.ts`, `alternates.canonical` across public routes, and `<`-escaped JSON-LD (`Organization`, `Product`, `BreadcrumbList`, plus `LocalBusiness` restricted to `verified && !isDemo` sellers).
  - Ran `@axe-core/playwright` across 7 key routes (`/`, `/shop`, `/products/[slug]`, `/cart`, `/checkout`, `/account/orders`, `/admin/products`): caught & fixed terracotta/ink contrast ratios in `src/app/globals.css` (`--color-terracotta-600: #9C4B21`, `--color-ink-500: #61645B`, bringing every surface contrast ≥ 4.92:1), resolved `label-content-name-mismatch` ARIA labels in `site-header-client.tsx`, `search-command.tsx`, `(auth)/layout.tsx`, `account/layout.tsx`, and `admin-shell.tsx`, and fixed sticky footer overlap on mobile `ProductForm` (`md:sticky`). After fixes, `a11y-seo.spec.ts` reports zero serious/critical violations on Desktop Chrome and Mobile Pixel 7.
- **2026-12-07 — Phase 14 (Tests, Playwright E2E, CI & Security Review)**:
  - Added `.github/workflows/ci.yml`, `playwright.config.ts`, `tests/unit/security-validators.test.ts` (5 tests), `tests/integration/security.test.ts` (4 tests), and Playwright specs `tests/e2e/{a11y-seo,storefront-checkout,admin-workflows}.spec.ts`.
  - Fixed local proxy interference (`http_proxy`) in `playwright.config.ts` so Chromium + `next start -H 127.0.0.1 -p 3030` run cleanly offline.
  - Completed `docs/security-review.md` verifying every checklist item from `docs/07-security-quality.md`.
- **2026-12-07 — Phase 15 (Demo Purge, Docs & Fresh-DB Verification)**:
  - Created `scripts/purge-demo.ts` (`pnpm demo:purge`, dry-run default + `--apply` transaction archiving demo products with historical orders and deleting unused demo products/sellers/localities/testimonials; tested dry-run cleanly).
  - Updated `README.md` with complete status, `--webpack` / `postcss.config.mjs` glibc 2.28 compatibility notes, script table, and launch checklist; wrote plain-language `docs/admin-guide.md`.
  - Completed fresh-database smoke test on temporary DB `tokrie_smoke`: `drizzle-kit migrate` → `pnpm db:seed -- --rbac-only` → `pnpm admin:create` → category/locality/PIN zone/seller/product creation → customer sign-up + cart + COD `placeOrder` → full 6-step delivery lifecycle to `delivered` (`SMOKE_OK` verified, then dropped `tokrie_smoke`).

## Final Verification Snapshot (2026-12-07)

- **Lint**: `pnpm lint` passed (0 errors).
- **Typecheck**: `npx next typegen && pnpm typecheck` (`tsc --noEmit`) passed (0 errors).
- **Unit + Integration Suite**: `pnpm test` (`vitest run` against real Postgres) — **16/16 test files passed, 51/51 tests passed**.
- **Production Build**: `DATABASE_URL="postgres://postgres@/tokrie?host=/tmp" pnpm build` (`next build --webpack`) succeeded across all **68 routes** (including `/opengraph-image.png`, `/sitemap.xml`, `/robots.txt`).
- **Playwright E2E + Accessibility**: `pnpm test:e2e` against built production server (`127.0.0.1:3030`) — **8 passed, 2 skipped** across `desktop-chrome` (1280×800) and `mobile-pixel-7` (zero critical/serious axe violations across all 7 audited routes; Razorpay tests skipped cleanly unless `E2E_RAZORPAY=1`).
- **Live Browser CSS & Visual Check**: Inspected rebuilt local server (`127.0.0.1:3031`) via `npx agent-browser` across `/`, `/shop`, and authenticated `/admin` (`bg: rgb(250, 247, 239)`, `212` CSS rules loaded, `Young Serif` display font active, `scrollW === innerW` on `1440px` desktop and `390px` mobile, zero console errors). Live `https://tokarie.campusloop.space` currently serves an older commit (`5b7984949c7c24cb.css`) predating commit `8319e85` (`postcss.config.mjs` + Tailwind v4 fixes) and will update once `pnpm cf:deploy` is run from a clean commit.
- **Checks not run here**: `pnpm cf:deploy` (no user authorization/network push requested) and `pnpm audit` / live Lighthouse (offline sandbox without external npm registry / PSI network access).

## Final Summary

- **What is built**: Full end-to-end **Ramgarh की Tokrie** storefront, checkout/order engine, customer account portal, RBAC-enforced admin control panel, automated test suite (Vitest + Playwright + axe-core), demo cleanup CLI, security review, and store owner handbook (`docs/admin-guide.md`).
- **What needs credentials before launch**: `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` / `NEXT_PUBLIC_RAZORPAY_KEY_ID` (for UPI/cards; COD works out of the box), `RESEND_API_KEY` + `EMAIL_FROM` (for transactional emails; in-app notifications & admin reset links work without it), `BLOB_READ_WRITE_TOKEN` (for production image uploads), `UPSTASH_REDIS_REST_*` (optional distributed rate limit), and `CRON_SECRET` (for `/api/cron/expire-reservations`).
- **Known limitations**: Invoices are printable HTML (no PDF generation); pricing is inclusive of tax without separate GST line calculation; SMS/WhatsApp provider integration stays a clean no-op seam until provider keys are supplied; host builds on glibc < 2.29 require `next dev --webpack` / `next build --webpack`.
- **Remaining launch tasks**: Run `pnpm demo:purge -- --apply`, replace all `[[REPLACE BEFORE LAUNCH]]` policy pages in `/admin/content`, enter verified Ramgarh localities & PIN codes in `/admin/localities`, configure production secrets, verify `pnpm audit --prod`, and deploy via `pnpm cf:deploy`.

## Post-Phase-15 Deployment, Branding & Media Updates

- **Brand, Social Links & Real Product Photography**:
  - Updated storefront wordmark to `Ramgarh की Tokrie` (`src/components/shared/logo.tsx`), extracted & cropped the official basket-and-wheat mark from the public Facebook page (`public/images/tokrie-logo.png`, `src/app/icon.png`), removed stale SVG favicon, and updated `src/app/manifest.ts` & `README.md`.
  - Added official Instagram (`https://www.instagram.com/officialtokrie`) and Facebook (`https://www.facebook.com/profile.php?id=61588277551223`) links with icons in `src/components/store/footer.tsx`, `src/server/db/seed/settings.ts`, and live Neon `store_settings`.
  - Downloaded 36 curated Wikimedia Commons product photographs plus the spice-bazaar hero photo into `public/images/products/*.jpg`, updated seed files (`products.ts`, `categories.ts`, `sellers.ts`, `marketing.ts`, `settings.ts`) and synced all live Neon `product_images`, `categories`, `sellers`, `banners`, and `collections` rows.
- **Cloudflare Workers Deployment (`3e3a0803e77dd415500ebf43d03b3517`)**:
  - Switched repo-local `.env` to the scoped Cloudflare Account API Token (`Officialtokrie@gmail.com's Account`), verified Cloudflare resources (`tokrie.in` zone active; zero D1/Hyperdrive DBs present; R2 not enabled on account), deployed OpenNext Worker `tokarie-ramgarh` backed by remote Neon Postgres (`fancy-water-18114570`), uploaded Worker secrets (`DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `BETTER_AUTH_SECRET`, `CRON_SECRET`), and attached custom domains `https://tokrie.in` & `https://ramgarh.tokrie.in`.
- **Admin Panel Enhancements**:
  - Added `/admin/inbox` (`Inbox & Subscribers`) module (`src/app/admin/inbox/page.tsx`, `src/server/services/admin-inbox.ts`, `src/server/actions/admin/inbox.ts`, `src/components/admin/modules/inbox-manager.tsx`, `src/server/validators/admin-inbox.ts`) to inspect/filter/mark read customer contact inquiries (`submitContactMessage`) and manage + export CSV newsletter subscribers (`newsletter_subscribers`).
  - Added permission-gated live queue badges in `AdminShell` / `AdminLayout` (`lowStock`, `pendingOrders`, `pendingSubmissions`, `pendingReviews`, `unreadInbox`) and added the Quick Actions toolbar + Marketplace Operations & Launch Readiness card on `/admin`.
  - Provisioned `rbscuj@gmail.com` as active `super_admin` in production Neon DB via `scripts/create-admin.ts`.
- **GitHub Metadata**: Updated `playlikemen/tokarie-ramgarh` repository `homepage` (`https://tokrie.in`), description, and topics (`ramgarh`, `ramgarh-tokrie`).
- **Verification**: `pnpm lint` passed (0 errors), `pnpm typecheck` passed (0 errors), `pnpm test` passed (16/16 files, 52/52 tests), and `pnpm build` succeeded across all 69 routes.

## Post-Phase-15 Storefront, Cart & PIN Fixes (2026-12-14)

- **Navbar & Mobile Nav Cleanup**: Decluttered `SiteHeaderClient` (`src/components/store/site-header-client.tsx`) by removing the header tagline, streamlining desktop primary links (`Shop`, `Categories`, `Local Sellers`, `About`) with `whitespace-nowrap` and `<Suspense>`-guarded `usePathname()` active styling, unboxing utility icon buttons (`SearchCommand`, `Wishlist`, `Cart`), adding a `compact` `LanguageToggle` variant in the header, and combining Notifications into a single Account `DropdownMenu`. Fixed `MobileBottomNav` active route matching for non-home routes.
- **Sample PIN Codes (`822012`, `825330`) & Checkout Consistency**: Added `822012` (Mesra / Ramgarh Corridor) and `825330` (Ramgarh / Kuju Corridor) plus `SAMPLE_SERVICEABLE_PINCODES` quick-fill chips in `src/lib/ramgarh-pincodes.ts`, `src/server/db/seed/localities.ts`, `src/components/store/pincode-checker.tsx`, and `src/components/store/checkout-client.tsx`. Synced `src/server/services/pricing.ts` (`quote()`) with `KNOWN_RAMGARH_AREAS` fallback so checkout and PDP PIN checks agree, fixed `pinStatusHint` error styling in `CheckoutClient`, and upserted `822012` and `825330` into live Neon `delivery_zones`.
- **Add-to-Cart & Hydration Resilience**: Made `mergeGuestCartToUser` and `addToCartItem` in `src/server/services/cart.ts` concurrency-safe using atomic guest cart claim + `onConflictDoUpdate` upserts, wrapped guest merge in `cart/page.tsx` and `checkout/page.tsx`, guarded `CartHydrator` and `WishlistHydrator` against transient hydration errors, and added `try/catch/finally` guards in `AddToCartButton`, `PdpCartActions`, and `CartViewClient`.
- **CI & Mobile E2E Stabilization**: Fixed `LanguageToggle` compact accessible naming, updated `playwright.config.ts` `webServer` database env handling, removed global `scroll-behavior: smooth` from `src/app/globals.css`, added spacing/positioning separation above the save bar in `ProductForm`, centered `"Create Product"` before clicking in `tests/e2e/admin-workflows.spec.ts`, and used `waitUntil: "commit"` on Next.js App Router registration redirects in `tests/e2e/admin-workflows.spec.ts` and `tests/e2e/a11y-seo.spec.ts`.
- **Verification**: `eslint .` passed (0 errors), `tsc --noEmit` passed (0 errors), `vitest run tests/unit` passed (6/6 files, 19/19 tests; integration/E2E suites verified via GitHub Actions `CI`), and `next build --webpack` succeeded across all 71 routes.

### Mobile E2E Overflow Fix, Storefront Polish & Cloudflare ISR Pipeline
- **Mobile E2E & Layout Fix**: Constrained grid/select flex widths across shared form containers (`src/components/shared/field.tsx`, `src/components/ui/select.tsx`, `src/components/admin/form-section.tsx`) and `src/app/layout.tsx`, and stabilized the mobile submit interaction in `tests/e2e/admin-workflows.spec.ts` so controls remain inside the 412px mobile viewport without horizontal overflow.
- **Storefront UI & Streaming UX**: Refined storefront cards, galleries, category tiles, mobile bottom nav, PDP purchase panel/actions, order summary, and checkout flow (`src/components/store/*`, `src/app/(store)/page.tsx`, `src/app/(store)/products/[slug]/page.tsx`) with dedicated streaming skeletons (`src/app/(store)/products/[slug]/loading.tsx`, `src/app/(store)/shop/loading.tsx`).
- **Next.js 16.5 ISR & Cloudflare Caching**:
  - Enabled AVIF/WebP image formats, `experimental.staleTimes`, and `optimizePackageImports: ["lucide-react"]` in `next.config.ts`.
  - Added `generateStaticParams` (with safe empty-array fallbacks) across PDP, category, seller, and locality routes, `listActiveProductSlugs` in `src/server/services/pdp.ts`, `updateTag` cache invalidation in checkout/order cancellation actions, and safe sitemap fallbacks in `src/app/sitemap.ts`.
  - Configured `open-next.config.ts` and `wrangler.jsonc` for Cloudflare Workers ISR using KV incremental cache (`NEXT_INC_CACHE_KV`) with regional cache, Durable Object queue (`DOQueueHandler`), and sharded tag cache (`DOShardedTagCache`), and upgraded `scripts/cf-strip-cache-components.mjs` to AST-transform `"use cache"` functions into ISO-date-reviving `unstable_cache` wrappers with `revalidate = 3600` on metadata routes.
  - Added `.github/workflows/deploy-cloudflare.yml` and updated `scripts/deploy-cloudflare.sh` to deploy with isolated non-symlinked dependencies to the dedicated Cloudflare account.

### Mobile Native App UX & Admin-Managed Banner/Flyer Carousels
- **Admin-Managed Flyer & Banner Carousels**:
  - Added cached storefront banner service (`src/server/services/banners.ts`) querying active, schedule-valid `banners` across `hero`, `promo_strip`, `homepage_mid`, and `category_top` placements.
  - Added `bannerSettingsValueSchema` (`src/server/validators/settings.ts`), `getBannerSettings()` (`src/server/services/settings.ts`), and `toggleBannerActiveAction`, `reorderBannerAction`, and `updateBannerSettingsAction` (`src/server/actions/admin/banners.ts`, `src/server/services/admin-content.ts`) with full audit logging and cache tag/path invalidation.
  - Upgraded `/admin/banners` (`src/components/admin/modules/banners-manager.tsx`, `src/app/admin/banners/page.tsx`) with Carousel & Flyer Slider Settings (auto-rotate, interval seconds, dots/arrows toggles, mobile hero aspect, per-slot enables), 1-click Live/Paused switch, Move Up/Down slide reordering, Duplicate Slide, desktop + mobile artwork previews, and CTA route presets.
  - Built swipeable, auto-advancing `BannerCarousel` (`src/components/store/banner-carousel.tsx`) with responsive desktop/mobile flyer switching, pill indicators, mobile `1/N` counter, and `prefers-reduced-motion` support; wired into `/`, `/shop`, and `/categories/[slug]`.
  - Wired `src/app/(store)/page.tsx` to honor admin-curated `section.productIds`, `section.categoryIds`, `section.sellerIds` (`listSellersByIds`), `hero.primaryCtaHref`/`secondaryCtaHref`, and all active `collections`, plus admin-managed `store` name/tagline/logo in `Logo` (`src/components/shared/logo.tsx`), `SiteHeader`, and `Footer`.
- **Flipkart-Like Mobile Native App Shell & UX**:
  - Upgraded `SiteHeaderClient` (`src/components/store/site-header-client.tsx`) with a sticky mobile app search bar row (`SearchCommand` trigger) and persistent `HeaderPincodeBar` (`src/components/store/header-pincode-bar.tsx`) delivery location modal.
  - Upgraded `MobileBottomNav` (`src/components/store/mobile-bottom-nav.tsx`) to an edge-to-edge native docked bottom tab bar (`Home`, `Categories`, `Shop`, `Cart`, `Account`) with active top indicator and safe-area inset support.
  - Added horizontal category icon strip and horizontal snap-scrolling product deal shelves on mobile in `src/app/(store)/page.tsx`, docked mobile `Add to Cart / Buy Now` bar in `src/components/store/pdp-cart-actions.tsx`, tighter mobile card ergonomics in `src/components/store/product-card.tsx` and `src/components/store/catalog-listing-view.tsx`, standalone PWA `manifest.ts` + `appleWebApp` metadata, and unit tests (`tests/unit/banner-validators.test.ts`).

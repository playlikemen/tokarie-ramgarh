# 01 — Architecture

## Stack (decided — do not swap)

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js 16.5** App Router, React 19.3, Turbopack (or `--webpack` on glibc < 2.29) | Already scaffolded with `cacheComponents: true` & `partialPrefetching: true`. Read `node_modules/next/dist/docs/` before using any API — Next 16 differs from older versions (e.g. `middleware.ts` → `proxy.ts`, async `params`/`searchParams`/`cookies()`/`headers()`, `"use cache"` + `cacheLife`/`cacheTag`, `updateTag`, two-arg `revalidateTag(tag, profile)`). |
| Language | TypeScript strict | No `any` without a comment explaining why. |
| Styling | Tailwind CSS v4 (CSS-first `@theme` in `globals.css`) | Tokens in `docs/03-design-system.md`. No `tailwind.config.js`. |
| Components | shadcn/ui (Radix) — run `pnpm dlx shadcn@latest init`, add components as needed into `src/components/ui` | Restyle to our tokens; never ship default shadcn look. |
| Icons | `lucide-react` | Never emoji as icons. |
| DB | PostgreSQL 16 (Neon in prod) | Money stored as **integer paise**. |
| ORM | Drizzle ORM + `postgres` (postgres-js) driver, `drizzle-kit` migrations | Schema in `src/server/db/schema/*.ts`. Migrations in `src/server/db/migrations`. |
| Auth | **Better Auth** (email + password; Drizzle adapter; DB sessions; built-in rate limit) | Handler at `src/app/api/auth/[...all]/route.ts`. |
| Validation | Zod v4 | Shared schemas in `src/server/validators`. Used by forms (client) and actions (server). |
| Env | `@t3-oss/env-nextjs` in `src/env.ts` | Optional integrations are optional vars; feature flags derive from presence. |
| Payments | Razorpay (Orders API + Checkout.js + webhook) | Sandbox keys in dev. Online payment hidden when keys absent. |
| Email | Resend | Disabled cleanly when key absent. |
| Storage | Vercel Blob (`@vercel/blob`, install when needed) behind a `StorageProvider` interface | Dev fallback writes to `public/uploads` **only when `NODE_ENV=development`**. |
| Rate limit | `@upstash/ratelimit` + `@upstash/redis` (install when needed), in-memory fallback in dev | |
| Charts | `recharts` | Admin only, lazy-loaded. |
| Tests | Vitest (unit + integration vs real Postgres `TEST_DATABASE_URL`), Playwright (e2e) | |
| Deploy | Vercel + Neon + Vercel Blob + Vercel Cron | See `docs/09-deployment.md`. |

## Directory layout

```
src/
  app/
    (store)/              public storefront, shared header/footer/bottom-nav layout
      (content)/          about, contact, faq, policies — CMS-driven pages
    (auth)/               login, register, forgot/reset password — minimal layout
    account/              customer dashboard (requires session)
    admin/                admin panel (requires staff role; separate layout)
    api/
      auth/[...all]/      Better Auth handler
      payments/razorpay/webhook/
      uploads/            signed upload endpoint (admin only)
      search/suggest/     typeahead JSON
      admin/orders/export/ CSV stream
      cron/expire-reservations/
    sitemap.ts, robots.ts, layout.tsx, globals.css, not-found.tsx, error.tsx
  components/
    ui/        shadcn primitives (restyled)
    store/     storefront components (ProductCard, FilterDrawer, ...)
    admin/     admin components (DataTable, StatCard, ...)
    account/   account components
    shared/    Price, Money, StatusBadge, EmptyState, Skeletons, Logo
  hooks/       client hooks
  lib/         pure utils (money, slug, format, cn, constants) — safe on client
  env.ts
  server/      SERVER ONLY — every file starts with `import "server-only"`
    db/        client.ts, schema/*, migrations/, seed/
    auth/      Better Auth config, getSession(), requireUser(), requireStaff()
    rbac/      permissions.ts (constants), can(), assertCan()
    services/  domain logic: catalog, cart, pricing, coupons, checkout, orders,
               inventory, payments, reviews, sellers, notifications, analytics, audit
    actions/   "use server" Server Actions — thin: validate → authorize → call service
    payments/  razorpay.ts (client, signature verify, webhook verify)
    notifications/ in-app + email dispatch, templates
    storage/   StorageProvider + blob/dev implementations
    validators/ zod schemas
scripts/       create-admin.ts, misc ops scripts
tests/         unit/, integration/, e2e/
```

## Layering rules

1. **Pages/components never touch the DB directly.** Server Components call read functions
   in `src/server/services/*` (queries). Mutations go through Server Actions in
   `src/server/actions/*` or route handlers.
2. **Actions are thin:** `parse(zod) → requireUser/assertCan → service → revalidate → typed
   result`. Business rules live in services so tests can call them without HTTP.
3. **Typed results, not thrown errors, cross the client boundary.** Use
   `type ActionResult<T> = { ok: true; data: T } | { ok: false; error: { code: ErrorCode; message: string; fieldErrors?: Record<string,string[]> } }`.
   Route handlers return the same `error` shape as JSON with a proper HTTP status.
4. **`proxy.ts` only does optimistic redirects** (no session cookie → `/login?next=`). Real
   checks happen in `admin/layout.tsx`, `account/layout.tsx`, **and again in every action /
   route handler**.
5. **Money:** integer paise everywhere in DB and services. Format only at render via
   `formatINR(paise)` in `src/lib/money.ts` (`Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`).
6. **Time:** store `timestamptz` (UTC). Display in `Asia/Kolkata`.
7. **IDs:** `uuid` primary keys (`gen_random_uuid()`); human-facing order numbers
   `TR-YYMMDD-XXXX` (unique, generated in a transaction).
8. **Caching (Next.js 16 Cache Components):** `cacheComponents: true` and
   `partialPrefetching: true` are enabled in `next.config.ts`. Route segment exports like
   `export const dynamic = ...` and `export const revalidate = ...` are **not supported**.
   Instead:
   - Cacheable catalog/settings reads use `"use cache"` with `cacheLife(...)` and
     `cacheTag(...)` (`products`, `product:<id>`, `categories`, `sellers`, `localities`,
     `settings`, `homepage`).
   - Request-time reads (`cookies()`, `headers()`, `searchParams`, `connection()`,
     uncached cart/account/admin queries) must sit inside `<Suspense>` boundaries so the
     static shell prerenders cleanly.
   - Admin/server mutations call `updateTag(tag)` in Server Actions for immediate
     read-your-own-writes, or `revalidateTag(tag, "max")` (or `{ expire: 0 }` in Route
     Handlers). Single-arg `revalidateTag(tag)` is deprecated in Next 16.
   - `proxy.ts` exports `proxy(request: NextRequest)` (replacing `middleware.ts`).
   - `params` and `searchParams` are Promises (`await params`, `await searchParams`);
     use global `PageProps`, `LayoutProps`, and `RouteContext` helpers where appropriate.
9. **Logging:** `src/server/log.ts` — structured `log.info/warn/error(event, data)`; never
   log secrets, full addresses, card/UPI data or passwords.

## Feature flags from env

`src/server/config.ts` exports:

```ts
export const features = {
  onlinePayments: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET),
  email: Boolean(env.RESEND_API_KEY),
  blobStorage: Boolean(env.BLOB_READ_WRITE_TOKEN),
  distributedRateLimit: Boolean(env.UPSTASH_REDIS_REST_URL),
};
```

The UI must reflect these honestly (e.g. hide "Pay online" if disabled; admin settings page
shows which integrations are configured).

## Seller-dashboard readiness

Every product, order item and inventory row carries `seller_id`. Order items snapshot the
seller. Roles/permissions are data, so a future `seller` role with row-level scoping
(`where seller_id = currentSeller`) can be added without schema rewrites.

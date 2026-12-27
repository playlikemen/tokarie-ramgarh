# 07 — Security, SEO, Performance, Accessibility, Testing

## Security checklist (each item must be true before launch)

**Auth & sessions**
- Better Auth email+password; min password 8 chars; hashing by Better Auth (scrypt).
- Session cookie `httpOnly`, `secure` in prod, `SameSite=Lax`. Session rotation on login.
- Password reset tokens single-use, 1 h expiry; reset email only via Resend (if email
  disabled, admin can generate a reset link from `/admin/customers/[id]` — logged).
- Better Auth rate limit enabled + our limiter on: login, register, forgot-password,
  `/api/search/suggest`, `/sell-with-us`, contact form, newsletter, coupon apply,
  `placeOrder`, review submit.

**Authorization**
- Every Server Action and route handler starts with `requireUser`/`requireStaff` +
  `assertCan`. Never rely on layout checks alone (actions are callable directly).
- Customer reads are always scoped: `where orders.user_id = session.user.id`. Use
  `notFound()` (not 403) for other users' resources to avoid enumeration.
- Order IDs exposed to customers are the order number + ownership check; never trust IDs
  in hidden inputs without ownership re-check.

**Input & output**
- zod-validate every action/route input (`.strict()` objects). Reject unknown keys.
- Markdown content rendered with a sanitizing renderer (`react-markdown` + `rehype-sanitize`)
  — no `dangerouslySetInnerHTML` on user/admin content.
- Upload: mime sniffing + extension allow-list, ≤ 5 MB, random filenames, images only.
- `?next=` redirects must be relative (`/^\/(?!\/)/`).
- CSV export: escape cells starting with `= + - @` (formula injection).

**Commerce integrity**
- Totals, discounts, shipping, stock — computed server-side only (`pricing.quote`).
- Atomic stock statements + transactions (see `02`/`05`). Idempotent `placeOrder`,
  payment capture and webhooks.
- Razorpay signature checks use `timingSafeEqual`; webhook amount must match order total.

**Platform**
- Security headers in `next.config.ts`: CSP (allow `checkout.razorpay.com`,
  `api.razorpay.com`, blob storage host), `X-Content-Type-Options`, `Referrer-Policy:
  strict-origin-when-cross-origin`, `Permissions-Policy`, `frame-ancestors 'none'`.
- Server Actions: keep Next's built-in origin check; set `serverActions.allowedOrigins`
  only for the production domain.
- Every `src/server/**` module imports `server-only`.
- Env validated at boot; no secrets in `NEXT_PUBLIC_*` except the Razorpay key id.
- Logs: no PII/secrets; hash IPs (`sha256(ip + BETTER_AUTH_SECRET)`).

## SEO

- `generateMetadata` on every public route: title template `%s · Ramgarh की Tokrie`,
  description, canonical (`alternates.canonical`), Open Graph + Twitter image.
- PDP JSON-LD `Product` (name, image, description, sku, brand = seller, offers with price
  in INR, availability, aggregateRating **only if** approved reviews exist). Seller pages:
  `LocalBusiness` **only** for verified, non-demo sellers. Breadcrumb JSON-LD on
  category/product.
- `sitemap.ts` + `robots.ts` as in `04-routes.md`. Demo products get `noindex` in
  production builds.
- Slugs: lowercase kebab, unique, stable; changing a slug keeps a redirect
  (`slug_redirects` table: old_slug, entity_type, entity_id) — add it if slugs are editable.

## Performance budgets

- LCP < 2.5 s on mid-range Android over 4G; CLS < 0.1; INP < 200 ms.
- Storefront JS: keep client components small (cart button, filters drawer, gallery,
  search sheet). Product grids are Server Components.
- `next/image` with explicit `sizes`; hero image `priority`; others lazy.
- Fonts via `next/font` (subset latin + devanagari where used).
- Recharts and admin-only code never imported in the storefront bundle.

## Accessibility

See `03-design-system.md#accessibility`. Add `@axe-core/playwright` checks to e2e for
home, listing, PDP, cart, checkout, account orders, admin products.

## Testing strategy

| Layer | Tool | Must cover |
|---|---|---|
| Unit | Vitest | `pricing.quote` (coupons of every type, caps, rounding, shipping thresholds), order status transition table, money formatting, slugify, zod validators, Razorpay signature verify (valid/invalid) |
| Integration | Vitest + real Postgres (`TEST_DATABASE_URL`, migrate + truncate per file) | placeOrder COD happy path; **concurrent placeOrder for last unit — exactly one succeeds** (run 10 in `Promise.all`); reservation expiry releases stock; webhook idempotency (same event twice → one capture); amount mismatch not marked paid; coupon usage limit under concurrency; customer cannot read another customer's order; operations_manager cannot write products; suspended user blocked; inventory adjust can't go below reserved; audit row written for status change |
| E2E | Playwright | register → browse → search → filter → PDP → add to cart → checkout COD → see order + timeline; admin login → create product → appears in shop → update order status → customer timeline updates; mobile viewport (Pixel 7) smoke of the same; Razorpay test mode flow behind `E2E_RAZORPAY=1` |

CI command order: `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm test:e2e`.

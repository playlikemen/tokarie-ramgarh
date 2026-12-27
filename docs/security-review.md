# Security Review — Ramgarh की Tokrie

Reviewed against the security checklist in [07-security-quality.md](./07-security-quality.md) and `.agent/rules/03-commerce-security.md`.

## Summary Verdict

All automated security controls (auth/session hardening, server-side RBAC, Zod `.strict()` input rejection, HTML/markdown sanitization, magic-byte upload validation, formula-safe CSV export, atomic transaction-backed inventory & pricing, timing-safe Razorpay signature & webhook deduplication, CSP & security headers) are implemented and verified in `src/server/**`, `next.config.ts`, `tests/unit/security-validators.test.ts`, and `tests/integration/security.test.ts`.

---

## Checklist Verification

### 1. Auth & Sessions
- **Password hashing & policy**: Better Auth `emailAndPassword` (`minPasswordLength: 8`, scrypt hashing) configured in `src/server/auth/auth.ts`.
- **Cookies & session flags**: Better Auth cookies (`httpOnly`, `SameSite=Lax`, `secure` in production); `useSecureCookies` enabled for production URLs.
- **Session revocation & suspended users**: `resolveSessionFromHeaders` in `src/server/auth/guards.ts` re-checks `user.status` from DB on every request, deletes the session and returns `null` if `status === "suspended"`. `setAdminCustomerStatus` (`src/server/services/admin-customers.ts`) and `updateStaffMember` (`src/server/services/admin-rbac.ts`) also explicitly delete active sessions when suspending or deactivating accounts.
- **Password reset tokens**: Generated via Better Auth single-use expiring tokens (`expiresIn: 3600`). When Resend email is disabled (`!features.emailEnabled`), `/forgot-password` degrades honestly without leaking user existence; admins with `customers.manage_status` or `staff.write` can generate a reset link on `/admin/customers/[id]` (logged in `audit_logs`).
- **Rate limiting**: Postgres-backed sliding/window rate limiter (`src/server/rate-limit.ts`) plus Better Auth built-in rate limit rules cover login, register, forgot-password, `/api/search/suggest`, `/sell-with-us`, `/contact`, newsletter subscribe, coupon apply, `placeOrder`, and review submission.

### 2. Authorization & Data Scoping
- **Server Actions & Route Handlers**: Every protected action in `src/server/actions/**` and API route (`/api/uploads`, `/api/admin/orders/export`) verifies `requireUser` / `requireStaff` and `assertCan(ctx, permission)` rather than relying on layout or client guards alone.
- **Customer resource isolation**: Queries in `src/server/services/account-orders.ts` and `src/server/services/addresses.ts` filter strictly by `eq(table.userId, sessionUserId)` and return `null` / `notFound()` when absent or unowned, preventing enumeration.
- **Staff RBAC**: Verified at service level (`requireStaff` + `assertCan`) across all admin services (`admin-catalog`, `admin-inventory`, `admin-orders`, `admin-customers`, `admin-coupons`, `admin-reviews`, `admin-sellers`, `admin-localities`, `admin-content`, `admin-rbac`). Role self-demotion and self-suspension are blocked.

### 3. Input Validation & Output Encoding
- **Strict Zod schemas**: Mutation schemas in `src/server/validators/**` enforce `.strict()` to reject unknown keys (`mass assignment` protection verified in `tests/unit/security-validators.test.ts`). URL query filter schemas coerce known query parameters and discard arbitrary keys safely.
- **Sanitized Markdown**: `src/components/shared/safe-markdown.tsx` renders Markdown with `react-markdown` + `rehype-sanitize` — `<script>`, `onerror`, and `javascript:` URIs are stripped (`tests/integration/security.test.ts`).
- **JSON-LD Serialization**: Storefront JSON-LD script tags in `page.tsx`, `products/[slug]/page.tsx`, `categories/[slug]/page.tsx`, and `sellers/[slug]/page.tsx` escape `<` to `\u003c` inside `JSON.stringify(...)` to block script-tag breakout.
- **Image Uploads**: `POST /api/uploads` requires staff authentication + write permission (`products.write` / `categories.write` / `sellers.write` / `content.write` / `settings.write`). `storeUploadedImage` (`src/server/storage/index.ts`) inspects PNG/JPEG/WEBP magic bytes (ignoring filename extensions), enforces <= 5 MB size cap, and saves with random UUID filenames.
- **Open Redirect Prevention**: `sanitizeNextPath()` (`src/server/validators/account.ts`) enforces strict relative paths matching `/^\/(?!\/)/` (tested against `//evil.com`, `https://...`, and `/\evil.com`).
- **CSV Formula Injection**: `toSafeCsvCell()` (`src/lib/csv.ts`) neutralizes cells beginning with `=`, `+`, `-`, `@`, tab, or CR by prefixing an apostrophe `'`. Used by `GET /api/admin/orders/export`.

### 4. Commerce Integrity
- **Server-side pricing**: `quoteOrder()` (`src/server/services/pricing.ts`) computes line subtotals, coupon discounts, category filters, caps, shipping fees, and totals strictly from database prices — client-supplied amounts are ignored.
- **Atomic stock & idempotency**: `placeOrder()` (`src/server/services/checkout.ts`) checks `idempotency_key` inside a DB transaction and reserves stock via conditional updates (`available >= qty`), rolling back cleanly on insufficient stock (`tests/integration/checkout-stock.test.ts` proves 10 concurrent buyers for 1 unit yield exactly 1 success).
- **Order lifecycle & audit**: Every transition in `transitionOrderStatus()` writes `order_status_history` and `audit_logs` within the same transaction.
- **Razorpay verification**: Client verification (`verifyRazorpaySignature`) and webhook signature checks (`verifyWebhookSignature`) in `src/server/payments/razorpay.ts` use `timingSafeEqual`. Webhook handler (`src/app/api/payments/razorpay/webhook/route.ts`) deduplicates by `(provider, event_id)` in `webhook_events` and rejects payment capture if `amountPaise !== order.totalPaise` (`tests/integration/payments.test.ts`).
- **Cron endpoint**: `POST /api/cron/expire-reservations` validates `Authorization: Bearer <CRON_SECRET>` using constant-time `timingSafeEqual`.

### 5. Platform & Transport
- **Security Headers (`next.config.ts`)**:
  - `Content-Security-Policy`: `default-src 'self'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, allowing `checkout.razorpay.com`, `api.razorpay.com`, `lumberjack.razorpay.com`, and `*.blob.vercel-storage.com` / `*.public.blob.vercel-storage.com`.
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `X-Frame-Options: DENY`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- **Module isolation & secrets**:
  - Server helpers/services/auth/payments import `"server-only"`.
  - `NEXT_PUBLIC_*` variables in `src/env.ts` contain only app URL/name, demo-badge toggle, and optional public `NEXT_PUBLIC_RAZORPAY_KEY_ID`.
  - Structured logger (`src/server/log.ts`) hashes IP addresses via `HMAC/SHA-256(ip + BETTER_AUTH_SECRET)` and never logs tokens or passwords.

---

## Remaining Launch Hardening Items

1. **Production CSP / Origin Check**: Before enabling `serverActions.allowedOrigins` in production, configure `NEXT_PUBLIC_APP_URL` to the canonical HTTPS origin and tighten `script-src` only if transitioning to nonce-based CSP (note Next.js 16 + Cloudflare Workers compatibility).
2. **External Credentials**: Supply real `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET`, `RESEND_API_KEY` + `EMAIL_FROM`, `BLOB_READ_WRITE_TOKEN`, and `CRON_SECRET` before flipping live traffic.
3. **Production Dependency Audit (`pnpm audit`)**: Not run offline due to sandbox network restriction; run `pnpm audit --prod` in CI / online shell before launch cutover.
4. **Cloudflare Header Check**: Ensure Cloudflare SSL/TLS is set to **Full (Strict)** and HSTS is enabled at Cloudflare edge when serving `tokrie.in` and `ramgarh.tokrie.in`.

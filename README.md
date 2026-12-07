<p align="center">
  <img src="public/images/tokrie-logo.png" width="72" height="72" alt="Ramgarh Tokrie brand logo" />
</p>

<h1 align="center">Ramgarh Tokrie (Tokrie Ramghar)</h1>

<p align="center"><em>Ramgarh ka apna local bazaar.</em></p>

<p align="center">
  An e-commerce marketplace for products made, grown and crafted in Ramgarh district, Jharkhand.<br/>
  Header brand: <strong>Ramgarh Tokrie</strong> · Domains: <a href="https://tokrie.in">tokrie.in</a> &amp; <a href="https://ramgarh.tokrie.in">ramgarh.tokrie.in</a>
</p>

---

## Status

Phases `00`–`15` are implemented and verified. Detailed verification logs, acceptance criteria proofs, and launch notes are tracked in [`PROGRESS.md`](PROGRESS.md).

| Area | State |
|---|---|
| Foundation: env, 42-table schema, migrations, Better Auth, RBAC | Done |
| Design system, Tailwind CSS v4 tokens, layouts, shared components | Done |
| Seed data (honest demo records flagged `is_demo`) | Done |
| Storefront: homepage, navigation, catalog, filters, trigram search | Done |
| Product pages, wishlist, moderated reviews, sellers, localities, CMS pages | Done |
| Cart, server-computed pricing & coupons, COD checkout, Razorpay gateway & webhooks | Done |
| Customer account: profile, saved addresses, order timeline, printable invoice, notifications | Done |
| Admin panel: analytics dashboard, catalog, inventory, orders, customers, coupons, reviews, sellers, submissions, localities & PINs, CMS, banners, settings, RBAC & audit log | Done |
| SEO (metadata, OG image, sitemap, robots, JSON-LD), CSP headers, accessibility & Playwright E2E + security review | Done |

---

## Features

**Storefront**
- Admin-controlled homepage sections: hero banner, featured categories, featured products, bestsellers, new arrivals, local sellers, artisan spotlight, seasonal collections, newsletter.
- Multi-level category catalog with URL-driven filters (price range, availability, seller, rating, discount, locality) and sorting.
- Full-text PostgreSQL search (`tsvector` + `pg_trgm` typo fallback), `/api/search/suggest` typeahead, and recent search memory.
- Product detail pages with variant selection, live available stock, PIN code delivery & COD check, moderated verified-buyer reviews, wishlist, related products, and recently viewed tracking.
- Local seller directory, locality pages, "Made in Ramgarh. Found on Tokrie." origin transparency (rendered only when set by an admin), and `"Sell With Us"` onboarding form.

**Commerce**
- Integer-paise server-side pricing engine (`quoteOrder`): computes line subtotals, coupon discounts, category filters, caps, shipping fees, and COD eligibility exclusively on the server.
- Atomic conditional stock updates (`available >= qty`) inside database transactions, preventing overselling under concurrent checkouts.
- Cash on Delivery (active out of the box) and Razorpay Online Payments (order creation, client HMAC signature verify, idempotent webhook capture with amount matching, timing-safe signatures).
- Full order lifecycle state machine (`placed → confirmed → processing → packed → shipped → out_for_delivery → delivered` plus cancel/return/refund branches), writing `order_status_history` and `audit_logs` atomically.

**Customer Account & Notifications**
- Better Auth email/password authentication with single-use password reset links, session revocation on account suspension, and `HttpOnly`/`SameSite=Lax` cookies.
- Saved shipping addresses, real-time order tracking timeline, customer cancel/return requests, printable HTML order invoices, and in-app notification inbox (+ Resend HTML email templates when configured).

**Admin Panel (`/admin`)**
- Permission-enforced RBAC (`super_admin`, `admin`, `operations_manager`, or custom roles) verified on every Server Action, API route, and service call.
- Recharts analytics computed strictly from non-demo orders/revenue/stock DB rows.
- Product, variant, gallery upload, category tree, atomic inventory movement ledger, order fulfillment & tracking updates, CSV export (formula-injection protected), customer masking (`customers.read_pii`), coupons, reviews moderation, seller verification & onboarding approvals, locality/PIN configuration, CMS pages/banners, site settings, staff/role management, and audit log viewer.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components), React 19, TypeScript strict |
| Styling & UI | Tailwind CSS v4 (`@tailwindcss/postcss`), `tw-animate-css`, shadcn/ui (Radix), `lucide-react`, `Young Serif` + `Mukta` |
| Database | PostgreSQL (Neon in production), Drizzle ORM, `postgres` driver |
| Auth | Better Auth (email + password, database sessions) |
| Validation | Zod v4 (`.strict()` inputs), `@t3-oss/env-nextjs` |
| Payments & Email | Razorpay, Resend, Vercel Blob (optional; degrades cleanly when keys are absent) |
| Testing | Vitest (unit + integration against real Postgres), Playwright + `@axe-core/playwright` |
| Hosting | Cloudflare Workers (`@opennextjs/cloudflare` + Wrangler) + Neon Postgres (`tokrie.in`, `ramgarh.tokrie.in`) |

---

## Getting Started

Requirements: Node 22+, pnpm 11, PostgreSQL 16+ (or Docker/Podman).

```bash
pnpm install
cp .env.example .env.local
# Generate secrets into .env.local:
# BETTER_AUTH_SECRET=$(openssl rand -base64 32)
# CRON_SECRET=$(openssl rand -base64 32)
docker compose up -d           # Starts Postgres with tokrie + tokrie_test DBs
pnpm db:migrate
pnpm db:seed                   # Prints demo login credentials once
pnpm dev                       # http://localhost:3000
```

> **Host Compatibility Note (glibc < 2.29 / Webpack + PostCSS):**
> On Linux hosts with older `glibc` (such as glibc 2.28), Next.js native SWC/Turbopack binary bindings do not load. Therefore `package.json` configures `"dev": "next dev --webpack"` and `"build": "next build --webpack"`, paired with `postcss.config.mjs` (`@tailwindcss/postcss`) so full Tailwind CSS v4 styles compile consistently via Webpack without Turbopack native bindings.

### Creating Your First Admin Account

```bash
pnpm admin:create --email owner@example.com --role super_admin
```

See [`docs/admin-guide.md`](docs/admin-guide.md) for daily store operations.

---

## Available Scripts

| Command | Purpose |
|---|---|
| `pnpm dev` / `pnpm build` / `pnpm start` | Develop (`next dev --webpack`), build (`next build --webpack`), serve |
| `pnpm lint` / `pnpm typecheck` | ESLint and strict TypeScript check |
| `pnpm test` / `pnpm test:e2e` | Vitest unit/integration suite (`TEST_DATABASE_URL`) and Playwright E2E suite |
| `pnpm db:generate` / `pnpm db:migrate` / `pnpm db:studio` | Drizzle migrations and DB studio |
| `pnpm db:seed` | Seed demo data (`--rbac-only` seeds roles/permissions without demo catalog/users) |
| `pnpm admin:create` | Create or promote a staff user (`--email`, `--role`, `--name`, `--password`) |
| `pnpm demo:purge` | Dry-run preview of demo cleanup; pass `-- --apply` to remove/archive demo data before launch |
| `pnpm cf:deploy` / `pnpm cf:tail` | Deploy committed `HEAD` to Cloudflare Workers (`tokrie.in`, `ramgarh.tokrie.in`), tail Worker logs |

---

## Environment Variables & Honest Degradation

All variables live in [`.env.example`](.env.example) and are validated at runtime in `src/env.ts`. External providers switch off cleanly without silent fakery:

| Integration | Variables | Fallback when unconfigured |
|---|---|---|
| Database | `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `TEST_DATABASE_URL` | Required |
| Auth | `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | Required |
| Payments (Razorpay) | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Online payment hidden at checkout; COD remains available |
| Email (Resend) | `RESEND_API_KEY`, `EMAIL_FROM` | Notifications stored in-app; password reset links generated by admin in `/admin/customers/[id]` |
| Image Storage | `BLOB_READ_WRITE_TOKEN` | Uploads write to local `public/uploads` in development only |
| Rate Limiting | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Postgres/in-memory rate limiter (`rate_limit_buckets`) |
| Cron | `CRON_SECRET` | `POST /api/cron/expire-reservations` rejects requests cleanly |

---

## Preparing for Real Store Launch

1. **Seed RBAC without demo data** on a fresh production DB: `pnpm db:migrate && pnpm db:seed -- --rbac-only`, then create your owner account via `pnpm admin:create`.
2. **Or purge demo data from an existing DB**:
   - Inspect what will be cleaned: `pnpm demo:purge`
   - Apply cleanup: `pnpm demo:purge -- --apply`
   - Demo products referenced by historical orders are archived (preserving integrity); unused demo products, sellers, localities, and testimonials are deleted.
3. **Replace policy placeholders**: Open `/admin/content` and update every `[[REPLACE BEFORE LAUNCH]]` policy (`about`, `shipping`, `returns`, `privacy`, `terms`, `contact`).
4. **Configure verified localities & PIN codes**: Add real Ramgarh blocks/towns and serviceable PIN codes in `/admin/localities` before launch.
5. **Deploy to Cloudflare Workers** (or Next.js Node/Vercel host): Ensure `.env.production.local` and Worker secrets (`wrangler secret put`) are set, commit clean changes, and run `pnpm cf:deploy`.

---

## Documentation

| Doc | Topic |
|---|---|
| [`docs/admin-guide.md`](docs/admin-guide.md) | Store owner handbook (catalog, orders, PINs, launch checklist) |
| [`docs/security-review.md`](docs/security-review.md) | Security audit checklist & verification report |
| [`docs/00-brief.md`](docs/00-brief.md) | Original client brief (source of truth) |
| [`docs/01-architecture.md`](docs/01-architecture.md) | Stack, layering, caching architecture |
| [`docs/02-database-schema.md`](docs/02-database-schema.md) | 42-table relational schema & locking rules |
| [`docs/03-design-system.md`](docs/03-design-system.md) | Warm editorial Indian D2C tokens, typography, accessibility |
| [`docs/04-routes.md`](docs/04-routes.md) | App routes & permissions map |
| [`docs/05-commerce-flows.md`](docs/05-commerce-flows.md) | Cart, pricing, Razorpay, order status machine |
| [`docs/06-admin-rbac.md`](docs/06-admin-rbac.md) | Roles, permissions, audit logging |
| [`docs/07-security-quality.md`](docs/07-security-quality.md) | Security checklist, SEO & testing targets |
| [`docs/08-seed-data.md`](docs/08-seed-data.md) | Honest demo data policy |
| [`docs/09-deployment.md`](docs/09-deployment.md) | Cloudflare Workers / Neon deployment guide |
| [`docs/10-roadmap.md`](docs/10-roadmap.md) | Phases `00`–`15` implementation roadmap |

---

## Known Limitations

- Online payments (Razorpay), transactional email (Resend), and cloud image uploads (Vercel Blob) stay disabled until API credentials are provided.
- Delivery availability in production requires verified Ramgarh PIN codes to be added in `/admin/localities`.
- Order invoices are rendered as clean printable HTML (`/invoice`) rather than downloadable binary PDFs.
- Product prices are treated as tax-inclusive in INR; itemized GST rate splitting is out of scope for v1.
- Automated WhatsApp/SMS notifications have an integration seam (`MessagingProvider` noop) for future provider wiring.

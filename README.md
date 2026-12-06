<p align="center">
  <img src="src/app/icon.svg" width="72" height="72" alt="Tokrie basket mark" />
</p>

<h1 align="center">Tokrie Ramghar</h1>

<p align="center"><em>Ramgarh ka apna local bazaar.</em></p>

<p align="center">
  An e-commerce marketplace for products made, grown and crafted in Ramgarh district, Jharkhand.<br/>
  Live: <a href="https://tokarie.campusloop.space">tokarie.campusloop.space</a> (demo data)
</p>

---

## Status

The app is being built in 16 phases (`prompts/00` to `prompts/15`). Live progress, verified
checks and known issues are tracked in [`PROGRESS.md`](PROGRESS.md).

| Area | State |
|---|---|
| Foundation: env, 42-table schema, migrations, Better Auth, RBAC | Done |
| Design system, layouts, shared components | Done |
| Seed data (clearly marked demo content) | Done |
| Storefront: homepage, navigation, catalog, filters, search | Done |
| Product pages, wishlist, reviews (moderated), sellers, localities, content pages | Done |
| Cart, coupons, checkout, Cash on Delivery, Razorpay | In progress |
| Customer account, order tracking, notifications | Planned |
| Admin panel: dashboard, products, inventory, orders, customers, coupons, sellers, content, roles, audit log | Planned |
| SEO, performance, accessibility, full test suite, launch docs | Planned |

## Features

**Storefront**
- Homepage sections driven by admin settings: hero, categories, featured, bestsellers, new
  arrivals, local sellers, artisan spotlight, seasonal collections, newsletter.
- Catalog with category tree, URL-driven filters (price, availability, seller, rating,
  discount, locality) and sorting.
- Full-text search with typo fallback (trigram), typeahead suggestions and recent searches.
- Product pages with gallery, variants, stock state, PIN code delivery check, moderated
  reviews, related and recently viewed products.
- Seller directory and profiles, shop by locality, "sell with us" submission form.
- "Made in Ramgarh. Found on Tokrie." local identity. Product origin is shown only when an
  admin has confirmed it.

**Commerce (in progress)**
- Server-computed pricing: totals, coupons, shipping and stock are never trusted from the client.
- Atomic stock reservation in transactions, so concurrent orders cannot oversell.
- Cash on Delivery and Razorpay (UPI, cards) with signature-verified, idempotent webhooks.
- Order status machine with a full history: placed → confirmed → processing → packed →
  shipped → out for delivery → delivered, plus cancel, return and refund branches.

**Admin (planned)**
- Role-based access (Super Admin, Admin, Operations Manager), enforced on the server.
- Products with variants and images, categories, inventory with movement history, orders,
  customers, coupons, reviews, sellers, localities and delivery PINs, homepage content,
  banners, settings, staff, roles and an audit log.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components), React 19, TypeScript strict |
| UI | Tailwind CSS v4, shadcn/ui (Radix), lucide-react, Young Serif + Mukta |
| Data | PostgreSQL (Neon in production), Drizzle ORM, `postgres` driver |
| Auth | Better Auth (email and password, database sessions) |
| Validation | Zod v4, `@t3-oss/env-nextjs` |
| Payments | Razorpay |
| Email | Resend |
| Tests | Vitest (unit and integration on real Postgres), Playwright |
| Hosting | Cloudflare Workers via OpenNext, Neon Postgres, custom domain `tokarie.campusloop.space` |

## Getting started

Requirements: Node 22, pnpm 11, PostgreSQL 16 (or Docker).

```bash
pnpm install
cp .env.example .env.local     # set BETTER_AUTH_SECRET: openssl rand -base64 32
docker compose up -d           # Postgres with tokrie + tokrie_test databases
pnpm db:migrate
pnpm db:seed                   # prints demo account credentials once
pnpm dev                       # http://localhost:3000
```

On hosts with glibc older than 2.29, Turbopack's native bindings can't load, so the `dev`
and `build` scripts use `--webpack`.

### Scripts

| Command | What it does |
|---|---|
| `pnpm dev` / `pnpm build` / `pnpm start` | Run, build, serve |
| `pnpm lint` / `pnpm typecheck` | ESLint, TypeScript |
| `pnpm test` / `pnpm test:e2e` | Vitest, Playwright |
| `pnpm db:generate` / `pnpm db:migrate` / `pnpm db:studio` | Drizzle migrations and studio |
| `pnpm db:seed` | Seed demo data (`--rbac-only` for roles only, refuses production without `--force-demo`) |
| `pnpm admin:create --email <email> --role super_admin` | Create or promote a staff account |
| `pnpm cf:deploy` / `pnpm cf:tail` | Deploy committed HEAD to Cloudflare Workers, stream Worker logs |

## Environment variables

All variables are listed in [`.env.example`](.env.example) and validated at startup in
`src/env.ts`. Optional integrations switch off cleanly when their keys are missing.

| Integration | Variables | Without it |
|---|---|---|
| Database | `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | Required |
| Auth | `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | Required |
| Razorpay | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Online payment hidden; COD only |
| Email | `RESEND_API_KEY`, `EMAIL_FROM` | In-app notifications only |
| Image storage | `BLOB_READ_WRITE_TOKEN` | Uploads work in development only |
| Rate limiting | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | In-memory limiter |
| Cron | `CRON_SECRET` | Expired payment reservations aren't released |

## Demo content

Seed data is for development only. Every demo seller, product, locality and testimonial is
flagged `is_demo` and labelled "(Demo)". There are no seeded reviews, no invented Ramgarh
businesses, no product origins and no PIN codes. Policy pages contain
`[[REPLACE BEFORE LAUNCH]]` markers. See [`docs/08-seed-data.md`](docs/08-seed-data.md)
for how to replace demo content with real suppliers and products.

## Project structure

```
src/
  app/            routes: (store), (auth), account, admin, api
  components/     ui (shadcn), store, admin, account, shared
  server/         server-only: db, auth, rbac, services, actions, payments, notifications
  lib/            client-safe utilities (money, slug, cn)
docs/             brief, architecture, schema, design system, flows, security, deployment
prompts/          phase-by-phase build prompts
tests/            unit, integration, e2e
```

## Documentation

| Doc | Topic |
|---|---|
| [`docs/00-brief.md`](docs/00-brief.md) | Product brief (source of truth) |
| [`docs/01-architecture.md`](docs/01-architecture.md) | Stack, layering, caching |
| [`docs/02-database-schema.md`](docs/02-database-schema.md) | Tables and critical transactions |
| [`docs/03-design-system.md`](docs/03-design-system.md) | Colours, type, components, accessibility |
| [`docs/04-routes.md`](docs/04-routes.md) | Routes and permissions |
| [`docs/05-commerce-flows.md`](docs/05-commerce-flows.md) | Cart, checkout, payments, order states, search |
| [`docs/06-admin-rbac.md`](docs/06-admin-rbac.md) | Roles, permissions, audit log |
| [`docs/07-security-quality.md`](docs/07-security-quality.md) | Security, SEO, performance, testing |
| [`docs/08-seed-data.md`](docs/08-seed-data.md) | Demo data policy |
| [`docs/09-deployment.md`](docs/09-deployment.md) | Setup and deployment |
| [`docs/10-roadmap.md`](docs/10-roadmap.md) | Build phases |

## Deployment

Production runs on a Cloudflare Worker (`tokarie-ramgarh`) with Neon Postgres. Commit,
then run `pnpm cf:deploy`. Setup, secrets and the Workers-specific notes (database driver,
Cache Components off on Workers) are in [`docs/09-deployment.md`](docs/09-deployment.md).

## Known limitations

- Online payments, transactional email and production image uploads need credentials
  (see the table above).
- Locality, block and delivery PIN data must be supplied and verified by the store owner.
- Invoices are printable HTML pages; there is no PDF generation.
- Prices are treated as inclusive of taxes; GST breakdown is not calculated.

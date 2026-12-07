# 09 — Local Setup & Deployment

## Local development

```bash
pnpm install
cp .env.example .env.local            # fill BETTER_AUTH_SECRET (openssl rand -base64 32)
# Postgres: docker compose up -d db   (add docker-compose.yml with postgres:16 + a tokrie_test db)
pnpm db:migrate
pnpm db:seed                          # prints demo credentials
pnpm dev                              # http://localhost:3000
```

Razorpay test mode: create test keys in the Razorpay dashboard → put in `.env.local`.
Webhooks locally: expose with `ngrok http 3000` (or `cloudflared`) and register
`https://<tunnel>/api/payments/razorpay/webhook` with events `payment.captured`,
`payment.failed`, `order.paid`, `refund.processed`, `refund.failed`.

## Production (Vercel + Neon + Vercel Blob)

1. **Neon:** create project (region `aws-ap-south-1` Mumbai). Copy pooled →
   `DATABASE_URL`, direct → `DATABASE_URL_UNPOOLED`.
2. **Vercel:** import repo, framework Next.js, set all env vars from `.env.example`
   (Production + Preview). Region `bom1`.
3. **Blob:** Vercel → Storage → Blob → connect → `BLOB_READ_WRITE_TOKEN` auto-added. Add
   the blob hostname to `images.remotePatterns` in `next.config.ts` and to CSP.
4. **Migrations:** run `pnpm db:migrate` against prod from CI or locally with the
   unpooled URL **before** promoting a deploy that needs them. Never `drizzle-kit push`
   in prod.
5. **RBAC + settings:** `pnpm db:seed --rbac-only` against prod, then
   `pnpm admin:create --email <owner> --role super_admin`.
6. **Razorpay live:** complete KYC, generate live keys, set `RAZORPAY_*` +
   `NEXT_PUBLIC_RAZORPAY_KEY_ID`, add the production webhook URL + secret.
7. **Resend:** verify sending domain (SPF/DKIM), set `RESEND_API_KEY`, `EMAIL_FROM`.
8. **Upstash:** create Redis DB (Mumbai), set REST URL/token.
9. **Cron:** `vercel.json` →
   `{"crons":[{"path":"/api/cron/expire-reservations","schedule":"*/5 * * * *"}]}` and set
   `CRON_SECRET`. (Hobby plan limits cron frequency — use Pro or an external pinger.)
10. **Domain + HTTPS**, then update `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL`.

## Launch checklist (client-facing; mirror in README)

- [ ] Real localities, delivery zones, sellers, products, photos entered; demo purged
- [ ] All `[[REPLACE BEFORE LAUNCH]]` content replaced (about, policies, terms, privacy)
- [ ] GSTIN / legal entity details in store settings & invoice
- [ ] Razorpay live keys + webhook verified with a ₹1 real order and refund
- [ ] Email domain verified; test each notification email
- [ ] Super admin created; default seed accounts removed in prod
- [ ] Lighthouse ≥ 90 perf / 100 a11y / 100 SEO on home, listing, PDP (mobile)
- [ ] Backups: Neon PITR enabled
- [ ] Privacy policy covers data stored (addresses, phone, order history)

## Live deployment: Cloudflare Workers + Neon (current)

Production runs on a Cloudflare Worker via OpenNext, not Vercel.

| Piece | Value |
|---|---|
| URL | `https://tokrie.in` &amp; `https://ramgarh.tokrie.in` (custom domains on the `tokrie.in` zone) |
| Worker | `tokarie-ramgarh` |
| Adapter | `@opennextjs/cloudflare` 1.20.x, config in `wrangler.jsonc` + `open-next.config.ts` |
| Database | Neon project `tokarie-ramgarh` (`fancy-water-18114570`), region `aws-ap-southeast-1`, Postgres 17, database `tokrie` |
| Worker secrets | `DATABASE_URL` (pooled), `DATABASE_URL_UNPOOLED`, `BETTER_AUTH_SECRET`, `CRON_SECRET` |
| Worker vars | `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_APP_NAME`, `BETTER_AUTH_URL`, `EMAIL_FROM` (in `wrangler.jsonc`) |

**Deploy:** commit, then `pnpm cf:deploy`. The script builds the committed HEAD in a
throwaway git worktree (uncommitted work never ships). It needs `CLOUDFLARE_API_TOKEN` (or `CLOUDFLARE_API_KEY` + `CLOUDFLARE_EMAIL`),
`CLOUDFLARE_ACCOUNT_ID` and `.env.production.local` (Neon URLs for the build).

**Logs:** `pnpm cf:tail`.

**Migrations on Neon:** load `.env.production.local` into the shell, then `pnpm db:migrate`
(uses `DATABASE_URL_UNPOOLED`).

### Workers-specific behaviour

- **Database driver.** `src/server/db/client.ts` picks the driver by runtime. Node uses
  `postgres`. On Workers it uses Neon's HTTP driver for queries, with an 8s timeout and
  retries for read-only queries, plus a short-lived WebSocket `Pool` per `db.transaction()`.
  Two things failed on Workers: the `postgres` driver's TLS upgrade (`Cannot call
  releaseLock() on a reader with outstanding read promises`), and sockets shared
  between requests.
- **Cache Components are off on Workers.** OpenNext 1.20 can't render Cache
  Components pages on workerd (renders hang; opennextjs-cloudflare PR #1318). The deploy
  script runs `scripts/cf-strip-cache-components.mjs` on the throwaway copy only.
  It turns off `cacheComponents`, removes `"use cache"` and stubs `cacheLife`/`cacheTag`,
  so pages render dynamically. Local dev and tests keep Cache Components. Remove the step
  once OpenNext supports them.
- **Turbopack/glibc.** Builds use webpack (`next build --webpack`) because this build host
  has glibc 2.28.

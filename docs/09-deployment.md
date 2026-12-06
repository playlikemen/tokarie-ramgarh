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

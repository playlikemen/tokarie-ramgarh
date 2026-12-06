# 10 — Roadmap (build order for Antigravity)

Each phase maps to one prompt in `/prompts`. Run them **in order**, one per agent session.
A phase is done only when its "Done when" list passes and `PROGRESS.md` is updated.

| # | Prompt file | Phase | Depends on |
|---|---|---|---|
| 00 | `prompts/00-kickoff.md` | Read docs, verify scaffold, confirm plan (no code beyond tooling) | — |
| 01 | `prompts/01-foundation.md` | Env, DB client, full schema + migrations, Better Auth, RBAC, guards, error/result types, logging, proxy | 00 |
| 02 | `prompts/02-design-system.md` | Tokens, fonts, shadcn init + restyle, shared components, layouts (store/auth/account/admin shells), placeholder art | 01 |
| 03 | `prompts/03-seed.md` | Seed script + create-admin (orders seeded later in 07) | 01 |
| 04 | `prompts/04-storefront-home-nav.md` | Announcement, header, mobile bottom nav, footer, homepage sections from settings | 02, 03 |
| 05 | `prompts/05-catalog-search.md` | /shop, categories, filters, sort, pagination, search + suggestions | 04 |
| 06 | `prompts/06-pdp-sellers-local.md` | PDP, gallery, PIN checker, reviews, related, recently viewed, wishlist, sellers, localities, sell-with-us, content pages | 05 |
| 07 | `prompts/07-cart-checkout-payments.md` | Cart, coupons, pricing engine, checkout, COD, Razorpay, webhook, cron, success page; seed orders | 06 |
| 08 | `prompts/08-account-tracking-notifications.md` | Auth pages, account area, orders, timeline, cancel/return, invoice, notifications + email | 07 |
| 09 | `prompts/09-admin-shell-dashboard.md` | Admin shell, nav by permission, dashboard analytics + charts | 01, 07 |
| 10 | `prompts/10-admin-catalog-inventory.md` | Products (variants, images, bulk), categories, inventory + movements | 09 |
| 11 | `prompts/11-admin-orders-customers-coupons.md` | Orders mgmt, status machine UI, refunds, CSV, customers, coupons, reviews | 10 |
| 12 | `prompts/12-admin-sellers-content-settings.md` | Sellers, submissions, localities + zones, banners, content, collections, settings, staff, roles, audit logs | 11 |
| 13 | `prompts/13-seo-perf-a11y.md` | Metadata, JSON-LD, sitemap/robots, headers/CSP, image + bundle perf, a11y pass | 12 |
| 14 | `prompts/14-tests-security.md` | Unit/integration/e2e suites from `07`, security review, fixes | 13 |
| 15 | `prompts/15-docs-launch.md` | README, setup/deploy docs, features list, limitations, purge-demo script | 14 |

Use `/verify` (workflow) at the end of every phase. Use `/ui-review` after phases 04–12.

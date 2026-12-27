<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Ramgarh की Tokrie — Agent Guide

Marketplace for products from Ramgarh district, Jharkhand. Tagline: "Ramgarh ka apna local bazaar."

## Read first (every session)

1. `docs/00-brief.md` — what to build (client brief, source of truth).
2. `docs/10-roadmap.md` + `PROGRESS.md` — where we are; do only the current phase.
3. The docs your phase prompt names (`docs/01`–`09`).
4. `node_modules/next/dist/docs/` for any Next.js API you touch (Next 16 differs from training data).

## Stack (fixed — do not swap)

Next.js 16 App Router · React 19 · TypeScript strict · Tailwind v4 (`@theme` in `src/app/globals.css`) · shadcn/ui · lucide-react · PostgreSQL + Drizzle ORM (`postgres` driver) · Better Auth · Zod v4 · Razorpay · Resend · Vercel Blob · Vitest + Playwright · pnpm.

## Commands

```
pnpm dev | build | lint | typecheck | test | test:e2e
pnpm db:generate | db:migrate | db:studio | db:seed
pnpm admin:create --email <e> --role super_admin
```

## Hard rules

- Server code lives in `src/server/**` and imports `server-only`. Pages never query the DB directly; they call services.
- Money is integer paise. Totals, discounts, shipping and stock are computed on the server only.
- Every Server Action / route handler: zod-parse → `requireUser`/`requireStaff` + `assertCan` → service → typed `ActionResult`.
- Stock changes use atomic conditional updates inside transactions. Order status changes write history + audit in the same transaction.
- No fake data presented as real: no invented Ramgarh businesses, reviews, testimonials, origins, analytics, or "payment successful"/"email sent" without a real result. Demo rows carry `is_demo`.
- No dead buttons. If a feature is not built yet, do not render its control.
- Follow `docs/03-design-system.md`. No gradients, glassmorphism, emoji icons, lorem ipsum.
- Do not edit `docs/00-brief.md`. Update other docs if you make a justified decision change, and note it in `PROGRESS.md`.
- Finish every phase with `pnpm lint && pnpm typecheck && pnpm test && pnpm build` passing, then update `PROGRESS.md`.
- Git: commit per phase as `playlikeboy <108283560+playlikeboy@users.noreply.github.com>`. Never add AI co-author trailers or "generated with" lines.

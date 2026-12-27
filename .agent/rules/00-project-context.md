---
trigger: always_on
---

# Project context — Ramgarh की Tokrie

- Product: e-commerce marketplace for Ramgarh district, Jharkhand. Brief: `docs/00-brief.md`.
- Read `AGENTS.md` and `PROGRESS.md` at the start of every task. Work only on the current phase from `docs/10-roadmap.md` unless the user says otherwise.
- Stack is fixed: Next.js 16 App Router, TypeScript strict, Tailwind v4, shadcn/ui, lucide-react, Postgres + Drizzle, Better Auth, Zod v4, Razorpay, Resend, Vercel Blob, Vitest, Playwright, pnpm. Do not add a competing library (no Prisma, NextAuth, Redux, axios, moment, styled-components) without writing the reason in `PROGRESS.md`.
- Next.js 16 has breaking changes vs. your training data. Before using a Next API (routing, caching, `proxy.ts`, Server Actions, metadata, images), read the matching file in `node_modules/next/dist/docs/`.
- Before saying a phase is done: `pnpm lint && pnpm typecheck && pnpm test && pnpm build` pass, and `PROGRESS.md` is updated honestly.

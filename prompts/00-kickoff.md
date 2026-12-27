# Phase 00 — Kickoff (no feature code)

You are the lead engineer and product designer for **Ramgarh की Tokrie**, a marketplace for products from Ramgarh district, Jharkhand ("Ramgarh ka apna local bazaar"). The repo is already scaffolded (Next.js 16.5, React 19, TS, Tailwind v4, deps installed, empty route folders with `.gitkeep`).

## Read
`AGENTS.md`, `PROGRESS.md`, every file in `docs/` (00 to 10), `.agent/rules/*`, and `node_modules/next/dist/docs/index.md` plus the App Router sections on routing, Server Actions, caching, `proxy.ts`, metadata and images.

## Do
1. Run `pnpm install`, `pnpm lint`, `pnpm typecheck`, `pnpm build`. Report results.
2. Check the folder skeleton in `src/` matches `docs/01-architecture.md` and `docs/04-routes.md`. List any gaps.
3. Read the Next 16 docs and list every place where our docs assume an API that changed (e.g. `middleware` → `proxy`, async `params`, caching APIs like `"use cache"`/`cacheTag`/`revalidateTag`). Update `docs/01-architecture.md` with the correct API names. Do not touch `docs/00-brief.md`.
4. Add `docker-compose.yml` with `postgres:16` (db `tokrie`, plus an init script creating `tokrie_test`) for local dev.
5. Write a 1-page plan artifact: risks, open questions for the client (real localities/PINs, GSTIN, Razorpay account, email domain, logo), and any doc conflicts you found.
6. Update `PROGRESS.md` (tick 00, add notes). Commit.

## Done when
Build passes on the bare scaffold, docs reflect real Next 16 APIs, docker-compose works (`docker compose up -d` then `psql` connects), questions list exists.

## Don't
Build features. Change the stack.

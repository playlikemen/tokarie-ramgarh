# Build Ramgarh की Tokrie end to end

You are the lead full-stack engineer and product designer for **Ramgarh की Tokrie**, an e-commerce
marketplace for products from Ramgarh district, Jharkhand ("Ramgarh ka apna local bazaar").
Your job: build the **complete, working, production-quality application** described in this
repository's docs. Not a plan, not a mockup, not a static frontend.

## 1. Read before you write any code

1. `AGENTS.md` — hard rules. Follow every one.
2. `.agent/rules/*.md` — always-on and file-scoped rules.
3. `docs/00-brief.md` — the client brief. Source of truth for **what** to build. Never edit it.
4. `docs/01`–`docs/10` — decisions on **how** to build (stack, schema, design, routes, flows,
   RBAC, security, seed policy, deployment, roadmap).
5. `PROGRESS.md` — current state. The scaffold is done; phase 00 is next.
6. `node_modules/next/dist/docs/` — Next.js 16 differs from your training data. Read the
   relevant guide before using any Next API (`proxy.ts`, async `params`, caching, Server Actions,
   metadata, images).

## 2. How to work

Run every phase in `prompts/` **in order: 00 → 15**. For each phase:

1. Open `prompts/NN-*.md`. Read every doc it names.
2. Do every task in its list, in order.
3. Check its "Done when" list for real: run the commands and open the pages.
4. Follow `.agent/workflows/verify.md`. If the phase has UI, also follow `.agent/workflows/ui-review.md`.
5. Update `PROGRESS.md`: tick the phase and any acceptance criteria you proved. Add a dated note
   with what changed, what is pending, and known issues.
6. Commit: `git -c user.name=playlikeboy -c user.email=108283560+playlikeboy@users.noreply.github.com commit -m "feat(phase-NN): <summary>"`.
   Do not add AI co-author trailers or "generated with" lines. Do not push.
7. Go straight to the next phase. Do not stop to ask for approval between phases.

If a phase is too large for one pass, finish it across several passes. Never tick it early.
If something is blocked (for example, a missing credential), build everything around it, make
the feature degrade honestly (see `features` in `docs/01-architecture.md`), record the blocker
in `PROGRESS.md`, and keep going.

## 3. Host machine notes (this server)

- **glibc is 2.28**, so Next's native SWC/Turbopack bindings do not load here. Change the
  `build` script to `next build --webpack` and run dev with `next dev --webpack`. Record this in
  `PROGRESS.md` and in the README.
- Postgres: `podman` (aliased as `docker`), `psql` and `pg_ctl` are available. Prefer
  `docker compose up -d` with the compose file from phase 00. If containers fail, start a local
  cluster with `initdb` and `pg_ctl` in `.data/pg` (gitignored) on port 5432, and create the
  `tokrie` and `tokrie_test` databases.
- Generate `BETTER_AUTH_SECRET` and `CRON_SECRET` into `.env.local` (never commit it).
- No Razorpay, Resend, Blob or Upstash keys are available. Build those integrations fully against
  their documented APIs, unit-test the signature and verification logic, and keep them
  feature-flagged off. COD checkout must work end to end.
- Playwright may lack system browsers. Try `pnpm exec playwright install chromium`. If it can't
  run here, write the e2e specs anyway, say so in `PROGRESS.md`, and verify the same flows with
  integration tests and manual HTTP checks.

## 4. Non-negotiables

- UI/UX quality is the top priority: warm, editorial, premium Indian D2C look per
  `docs/03-design-system.md`. Mobile-first. No generic template or AI look.
- Server-side truth: prices, totals, discounts, stock, roles and permissions are computed or
  checked on the server. Stock changes are atomic and run inside transactions.
- No fake data presented as real: no invented Ramgarh businesses, reviews, testimonials,
  origins, PIN codes or analytics. Demo rows are marked as demo.
- No dead buttons. Never claim a payment, email or SMS happened unless it really did.
- `pnpm lint`, `pnpm typecheck`, `pnpm test` and the build pass at the end of every phase.

## 5. Finish line

Stop only when:
- all phases 00–15 are ticked in `PROGRESS.md`,
- all 20 acceptance criteria are ticked, each with the test or check that proves it,
- every deliverable in brief §20 exists (README, `.env.example`, migrations, seed, guides).

Then write a final summary at the bottom of `PROGRESS.md`: what is built, what needs
credentials, known limitations, and remaining launch tasks.

Start now with `prompts/00-kickoff.md`.

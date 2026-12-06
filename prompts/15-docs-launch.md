# Phase 15 — Documentation and launch prep

## Read
`docs/00-brief.md` §20, `docs/08-seed-data.md`, `docs/09-deployment.md`, `PROGRESS.md`.

## Tasks
1. `scripts/purge-demo.ts` per the seed doc (dry-run by default, `--apply` to execute, prints a report).
2. Rewrite `README.md` (replace the create-next-app text): product summary with screenshots, feature list (only what is really built), tech stack, local setup, database setup, seeding, demo credentials note, Razorpay setup (test and live, webhook events), admin creation, environment variable table, deployment guide (link `docs/09-deployment.md`), integrations needing credentials, replacing demo content, known limitations and remaining launch tasks, project structure, scripts, testing.
3. `docs/admin-guide.md`: plain-language guide for the store owner (add a product, process an order from placed to delivered, refund, add a seller, manage delivery PINs, edit homepage, add staff).
4. Final pass on `PROGRESS.md`: everything ticked or explained.
5. Production build smoke test with a fresh database: migrate → `db:seed --rbac-only` → `admin:create` → log in → create a category, seller, product → buy it with COD in another browser → deliver it from admin.

## Done when
A new developer can go from clone to running app using only the README. The client can run the store using only `docs/admin-guide.md`. All deliverables in brief §20 exist.

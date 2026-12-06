# Phase 14 — Test suite completion and security review

## Read
`docs/07-security-quality.md` (Security checklist, Testing strategy). `.agent/rules/03-commerce-security.md`.

## Tasks
1. Fill every gap in the testing table: unit, integration (real Postgres), and Playwright e2e flows (desktop + Pixel 7 viewport). Razorpay e2e behind `E2E_RAZORPAY=1` with test keys.
2. Add `playwright.config.ts` with a `webServer` that runs a production build against a seeded test database.
3. Add GitHub Actions CI (`.github/workflows/ci.yml`): Postgres service, install, lint, typecheck, unit + integration, build, e2e (Chromium). Cache pnpm.
4. Security review: go through the Security checklist line by line and write the result (pass / fixed / open) in `docs/security-review.md`. Specifically try: calling admin Server Actions as a customer; reading another user's order by ID; tampering with price/quantity in the checkout request; replaying a webhook; uploading a non-image; open-redirect via `?next=`; CSV formula injection; XSS in product description and reviews; brute-forcing login (rate limit).
5. Fix every issue found. Re-run the suite.
6. Coverage report for `src/server/services` — aim ≥ 80% lines on pricing, coupons, inventory, checkout, order-status, payments.

## Done when
CI is green. All 20 acceptance criteria in `PROGRESS.md` are ticked with the test or manual check that proves each. `docs/security-review.md` has no open high-severity items.

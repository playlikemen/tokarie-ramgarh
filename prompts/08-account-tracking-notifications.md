# Phase 08 — Auth pages, customer account, order tracking, notifications

## Read
`docs/00-brief.md` §8 and §13, `docs/05-commerce-flows.md` (status machine, tracking UI), `docs/04-routes.md`, `docs/07-security-quality.md` (auth).

## Tasks
1. `(auth)` pages: login, register (name, email, phone, password), forgot password, reset password. `?next=` support (relative only). Friendly errors, rate-limit messages, password visibility toggle. Account-created notification.
2. `/account` overview, `/account/profile` (name, phone, change password), `/account/addresses` (CRUD, default address, PIN validation).
3. `/account/orders`: list with status badges, filters (all / active / delivered / cancelled), pagination. `/account/orders/[id]`: `OrderTimeline` from real history, items, address, payment info (method, status, masked reference), courier + tracking number (copy) + URL + expected date, delivery notes, actions: cancel (direct or request per rules), request return (within window, reason required), retry payment (pending online). Ownership enforced with `notFound()`.
4. Invoice: `/account/orders/[id]/invoice` printable page (store details from settings, GSTIN if set, items, totals, "prices inclusive of applicable taxes"). Print button uses `window.print()`.
5. Notifications: `services/notifications.ts` — create rows inside the business transaction, then `dispatchPending()` after commit: email via Resend with simple branded HTML templates for each type in the brief; record `notification_deliveries` with the real outcome (`skipped` when email is not configured). `/account/notifications` with unread state, mark read / mark all read; bell with count in header.
6. SMS/WhatsApp: provider interface + `NoopProvider` that records `skipped`. No fake sends.
7. Tests: customer A cannot load customer B's order page, invoice, or cancel action (all `NOT_FOUND`); cancel rules per status; return window; notification delivery row is `skipped` without `RESEND_API_KEY` and `sent` with a mocked successful provider.

## Done when
Acceptance criteria 1, 10, 11 pass in the browser. Timeline updates after a status change made via the service. `/verify` + `/ui-review` pass.

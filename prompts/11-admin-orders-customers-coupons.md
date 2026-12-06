# Phase 11 — Admin orders, customers, coupons, reviews

## Read
`docs/06-admin-rbac.md` (order detail page), `docs/05-commerce-flows.md` (status machine, refunds), `docs/07-security-quality.md` (PII, CSV).

## Tasks
1. **Orders list** `/admin/orders`: search by order number / customer email / phone, filters (date range, status, payment status, payment method, customer), sort, pagination, bulk (export selected, mark packed via the status service). Status and payment badges.
2. **Order detail** `/admin/orders/[id]` per the RBAC doc: only valid next statuses offered; required note for cancel/return/refund; shipping card (courier, tracking number, URL, expected delivery date — saving it writes history note "Shipping details updated"); internal notes vs customer-visible delivery notes; history timeline with actor names; payment attempts; refund panel (Razorpay refund API for online payments, manual record for COD; partial refunds allowed; webhook completes status); invoice link.
3. CSV export `/api/admin/orders/export` streaming, same filters, formula-injection safe, `orders.export` permission, audit entry.
4. **Customers** `/admin/customers` and `/[id]`: list with order count, total spend, last order, status; search; profile with orders and addresses; PII masked unless `customers.read_pii`; suspend/reactivate (signs out sessions, audit); admin-generated password reset link.
5. **Coupons** `/admin/coupons`: CRUD for every coupon field in the schema, product/category pickers, usage stats from redemptions, activate/deactivate, validation (dates, percent ≤ 100, cap rules).
6. **Reviews** `/admin/reviews`: moderation queue (pending first), approve/reject with note, recompute rating in the same transaction.
7. Tests: invalid transitions rejected; status change creates history + notification + audit with actor; ops manager can update status but not refund; PII masked for roles without `customers.read_pii`; CSV escapes `=cmd`.

## Done when
Acceptance criteria 15 and 17 hold; a status change in admin appears on the customer's timeline with timestamp. `/verify` + `/ui-review` pass.

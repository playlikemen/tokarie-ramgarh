# Phase 07 — Cart, coupons, checkout, COD, Razorpay

Highest-risk phase. Use Planning mode. Write the service tests first.

## Read
`docs/05-commerce-flows.md` (all of it, twice), `docs/02-database-schema.md` (orders, payments, coupons, inventory, transactions), `docs/07-security-quality.md`. Razorpay docs: Orders API, Standard Checkout, payment signature verification, webhooks and webhook signature validation.

## Tasks
1. `services/pricing.ts` `quote()` and `services/coupons.ts` exactly as specified. Unit-test every coupon type, cap, scope, first-order rule, rounding, shipping threshold.
2. `services/inventory.ts`: `reserve`, `commit`, `release`, `restore` — atomic statements, movement rows, variant-ordered locking.
3. `services/cart.ts` + actions (add, update, remove, apply/remove coupon), guest cookie `tr_cart`, merge on login (hook into Better Auth sign-in). `/cart` page with `quote.issues` shown inline, coupon field, `OrderSummary`, continue shopping, checkout CTA. Header badge live. Turn on add-to-cart in ProductCard and PDP; Buy Now flow.
4. `services/checkout.ts` `placeOrder` (idempotency key, one transaction, order number, snapshots, reservation, coupon redemption, history, clear cart lines). COD path commits stock. Razorpay path creates gateway order after commit.
5. `src/server/payments/razorpay.ts`: client, `createGatewayOrder`, `verifyPaymentSignature`, `verifyWebhookSignature` (timing-safe). `markPaymentCaptured` / `markPaymentFailed` idempotent services.
6. `/checkout` (requires login): address select/add, contact, delivery instructions, PIN serviceability, payment method options gated by `features` and COD rules, summary, place order button with pending state and idempotency key. Razorpay Checkout.js loaded with `next/script` only when chosen. Retry payment and switch-to-COD flows on failure.
7. `/api/payments/razorpay/webhook` (raw body, signature, `webhook_events` dedupe, amount check). `/api/cron/expire-reservations` (bearer `CRON_SECRET`, releases stock, cancels order with history note). `vercel.json` cron entry.
8. `/checkout/success?order=`: ownership check, honest pending/paid/COD states, polling while payment pending, links to order detail.
9. `services/order-status.ts` `transitionOrderStatus()` with the transition table and side effects (stock, coupon release, delivered_at, COD paid on delivery). Notifications are created as rows (delivery in phase 08).
10. Finish `seedOrders()` in the seed using these real services.
11. Integration tests (from `docs/07-security-quality.md`): COD happy path; 10 concurrent orders for the last unit → exactly 1 succeeds; double submit with same idempotency key → one order; webhook replay → one capture; amount mismatch not marked paid; reservation expiry releases stock; coupon usage limit under concurrency; price changed between cart and checkout → blocked with issue.

## Done when
A customer can buy with COD end to end in the browser. With Razorpay test keys, a test UPI/card payment marks the order paid via both the client verify and the webhook, with no double capture. All listed tests pass. `/verify` + `/ui-review` pass.

## Don't
Ever mark a payment paid without signature verification. Trust any client amount. Show the Razorpay option when keys are missing.

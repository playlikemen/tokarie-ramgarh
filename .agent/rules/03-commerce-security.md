---
trigger: glob
globs: src/server/**/*.ts, src/app/api/**/*.ts, src/proxy.ts
---

# Commerce & security rules

- Never trust the client for price, discount, shipping, total, stock or role. Recompute with `pricing.quote()`.
- Stock: atomic conditional `UPDATE ... WHERE on_hand - reserved >= $q RETURNING` inside a transaction. Lock lines in `variant_id` order. Write an `inventory_movements` row for every change.
- Order status changes go through `transitionOrderStatus()` only. It validates the transition, writes `order_status_history`, notification and audit log in one transaction.
- Payments: verify Razorpay signatures with `crypto.timingSafeEqual`. The webhook verifies the raw body, dedupes on `webhook_events (provider, event_id)`, and checks amount == order total. Capture logic is idempotent.
- AuthZ in every action and route: `requireUser()` or `requireStaff()` + `assertCan(perm)`. Layout checks are not enough. Use `notFound()` for other users' resources.
- Rate-limit auth, search suggest, public forms, coupon apply, placeOrder.
- Never log secrets, passwords, tokens or full addresses/phones. Hash IPs.
- Email/SMS: record the real provider result in `notification_deliveries`. Never report "sent" on failure or when the integration is not configured.

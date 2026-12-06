# 05 — Commerce Flows (cart → checkout → payment → fulfilment)

## Pricing engine — `src/server/services/pricing.ts`

One pure function used by cart, checkout and order creation:

```ts
quote(input: { lines: { variantId; quantity }[]; couponCode?; pincode?; userId? }, db)
  → { lines: QuoteLine[]; itemsSubtotal; discount; shipping; total;
      coupon?: { code; discount } ; couponError?: CouponErrorCode;
      issues: QuoteIssue[] }  // OUT_OF_STOCK, QTY_REDUCED, PRICE_CHANGED, INACTIVE, NOT_SERVICEABLE, COD_UNAVAILABLE
```

- Reads live variant prices, active status and `available` stock from DB. Client values
  are ignored except variantId/quantity/couponCode/pincode.
- Shipping: `delivery_zones.shipping_fee_paise` override → else `settings.delivery.flatFeePaise`,
  free when `itemsSubtotal - discount ≥ freeShippingThresholdPaise`.
- Coupon (in `coupons.ts`): active, within dates, `times_used < usage_limit`, per-customer
  count < limit, first-order (user has no non-cancelled orders), min order on eligible
  subtotal, scope (products/categories) → discount on eligible lines only, cap by
  `max_discount_paise`, never exceed eligible subtotal. Allocate discount across eligible
  lines proportionally (store `line_discount_paise`), remainder to the largest line.
- All amounts integer paise; percentage discounts round **down** to the paise.

## Cart

- Guest: `tr_cart` httpOnly, `SameSite=Lax`, secure cookie holding an opaque random token
  → `carts.guest_token`. Logged in: `carts.user_id`. On login, merge then delete guest
  cart.
- Server Actions: `addToCart`, `updateCartItem`, `removeCartItem`, `applyCoupon`,
  `removeCoupon`. Each returns the fresh `quote`. Header badge count via a small cached
  server read + `router.refresh()`/optimistic update.
- Cart page renders `quote.issues` inline (e.g. "Price changed from ₹240 to ₹260",
  "Only 2 left — quantity reduced").
- "Buy Now" = add line + redirect to `/checkout?buyNow=<variantId>:<qty>` which quotes only
  that line (does not wipe the cart).

## Checkout (requires login)

1. Address step: pick saved or add new (zod-validated, Indian PIN `^[1-9][0-9]{5}$`, phone
   `^[6-9][0-9]{9}$`). PIN checked against `delivery_zones` → if not serviceable, block
   with clear message.
2. Summary + coupon + payment method (COD shown only if zone `cod_available` and
   `settings.delivery.codEnabled` and total ≤ `codMaxOrderPaise`; Razorpay shown only if
   `features.onlinePayments`).
3. `placeOrder` action (idempotency key = client-generated UUID stored in
   `orders.idempotency_key` (unique) so double-clicks return the same order):
   - In **one transaction**: re-run `quote`; abort on any blocking issue (return issues to
     UI); generate order number; insert order + items (snapshots); reserve stock (see
     schema doc, transaction 1); insert coupon redemption + `times_used += 1` (conditional
     update respecting `usage_limit`); history row `placed`; clear purchased cart lines.
   - **COD:** commit stock immediately; `payment_status = pending` (COD collected on
     delivery → set `paid` when admin marks delivered); notification `order_placed`;
     redirect to success.
   - **Razorpay:** `reservation_expires_at = now() + 15 min`; after commit, create a
     Razorpay Order (`amount = total_paise`, `receipt = order_number`, `notes.orderId`);
     insert `payments(status=pending, razorpay_order_id)`; return `{ keyId,
     razorpayOrderId, amount, prefill }` to the client to open Checkout.js.
4. Client success handler POSTs `{razorpay_order_id, razorpay_payment_id,
   razorpay_signature}` to `verifyRazorpayPayment` action → HMAC-SHA256
   (`order_id|payment_id`, key secret) with `crypto.timingSafeEqual` → mark payment
   `captured`, order `payment_status=paid`, commit stock. Order status stays `placed`
   (staff moves it to `confirmed`). Notification `payment_success`.
5. **Webhook is the source of truth** (`payment.captured`, `payment.failed`,
   `order.paid`, `refund.processed`, `refund.failed`): verify `X-Razorpay-Signature` over the
   **raw body** with `RAZORPAY_WEBHOOK_SECRET`; insert into `webhook_events` (unique
   event id) — on conflict, return 200 and stop; apply the same idempotent
   `markPaymentCaptured(paymentId)` service the client path uses (it no-ops if already
   captured). Amount in event must equal `orders.total_paise`, else flag + alert, don't
   mark paid.
6. Failure / dismissal: client shows "Payment didn't go through" with **Retry payment**
   (creates a new Razorpay order for the same app order while reservation is valid) and
   **Switch to COD** (if eligible). Expired reservations are released by the cron route →
   order `cancelled` with history note "Payment not completed in time".
7. Success page reads order by number **and** ownership; shows pending state honestly
   ("Waiting for payment confirmation…" with polling up to 30 s) rather than assuming
   success.

## Order status machine — `src/server/services/order-status.ts`

```
placed → confirmed → processing → packed → shipped → out_for_delivery → delivered
placed|confirmed|processing → cancellation_requested (customer) → cancelled | (back to prior, staff rejects)
placed|confirmed|processing|packed → cancelled (staff)
delivered → return_requested (customer, within settings.returnWindowDays, default 7) → returned | delivered (rejected)
returned | cancelled(paid online) → refund_initiated → refunded
```

- `TRANSITIONS: Record<OrderStatus, OrderStatus[]>` + `who` (customer/staff/system).
- Customer cancel: direct `cancelled` if status `placed` and unpaid COD; otherwise
  `cancellation_requested`.
- Side effects per transition: release/restore stock on cancel (reserved vs committed),
  release coupon redemption on cancel before ship, set `delivered_at`, COD → `paid` on
  delivered, refund via Razorpay API on `refund_initiated` for online payments (record
  `refunds` row; webhook completes it; COD refunds are marked manual with a note).
- Every transition writes `order_status_history` + notification + audit log in the same
  transaction. Email is sent **after commit** (outbox pattern: notification row first,
  delivery attempt after, delivery row records real outcome).

## Order tracking UI

`OrderTimeline` renders the canonical happy path as steps, filling completed steps with
timestamps from history; side-branch statuses (cancel/return/refund) render as a distinct
appended segment. Courier, tracking number (copy button), tracking URL (external link) and
expected delivery date shown when present. Data comes only from `order_status_history` +
order fields.

## Inventory admin

- Adjust stock: `inventory.adjust` action with reason + note → conditional update (never
  below `reserved`) + movement + audit.
- Low stock = `available ≤ low_stock_threshold`; out of stock = `available = 0`.
  Storefront: "Out of stock" badge + disabled add-to-cart; "Only N left" when ≤ threshold.
- Product listings exclude archived/draft; out-of-stock still listed (sorted after in-stock
  when sort = relevance/popularity) and filterable via Availability.

## Search — `src/server/services/search.ts`

- `websearch_to_tsquery('simple', unaccent(q))` against `products.search_vector` + join
  category/seller names; rank with `ts_rank_cd`; fallback to trigram `similarity(name, q) >
  0.25` when FTS returns nothing (typos).
- Suggestions: prefix/trigram on product names, category names, seller names (≤ 8, grouped).
- Recent searches: localStorage (max 8), clearable.
- Filters are URL params: `category, sub, min, max, inStock, seller, rating, discount,
  locality, sort (newest|popular|price_asc|price_desc|relevance), page`.

# 02 — Database Schema (Drizzle / PostgreSQL)

Conventions: snake_case tables/columns; `id uuid pk default gen_random_uuid()`;
`created_at`, `updated_at timestamptz not null default now()` on every mutable table;
money = `integer` paise (`*_paise`); soft delete via `archived_at` where noted; enums as
`pgEnum`. Split schema files by domain under `src/server/db/schema/` and re-export from
`index.ts`. Enable extensions in the first migration: `pgcrypto`, `pg_trgm`, `unaccent`.

Better Auth owns `user`, `session`, `account`, `verification` — generate them with
`pnpm dlx @better-auth/cli generate` into `schema/auth.ts`, then extend `user` via Better
Auth `additionalFields` (`phone`, `status`).

## Enums

```
user_status:        active | suspended
staff_role_key:     (none — roles are rows, see roles table)
product_status:     draft | active | archived
seller_status:      pending | active | inactive
verification_status: unverified | verified | rejected
submission_status:  pending | approved | rejected
order_status:       placed | confirmed | processing | packed | shipped | out_for_delivery |
                    delivered | cancellation_requested | cancelled | return_requested |
                    returned | refund_initiated | refunded
payment_method:     razorpay | cod
payment_status:     pending | authorized | captured | failed | refunded | partially_refunded
order_payment_status: unpaid | pending | paid | failed | refunded | partially_refunded
coupon_type:        percentage | fixed
coupon_scope:       all | products | categories
inventory_reason:   initial | restock | adjustment | damage | return | order_reserved |
                    order_released | order_committed | order_cancelled
review_status:      pending | approved | rejected
banner_placement:   hero | promo_strip | category_top | homepage_mid
notification_type:  account_created | order_placed | payment_success | payment_failed |
                    order_confirmed | order_packed | order_shipped | order_out_for_delivery |
                    order_delivered | order_cancelled | refund_initiated | refund_completed |
                    return_update | system
notification_channel: in_app | email | sms | whatsapp
delivery_status:    queued | sent | failed | skipped
```

## Identity & access

**user** (Better Auth) + `phone text`, `status user_status default active`.

**user_addresses** — id, user_id→user (cascade), label, full_name, phone, line1, line2,
landmark, city, district, state (default 'Jharkhand'), pincode `char(6)`, locality_id→localities
null, is_default bool. Index (user_id). Partial unique (user_id) where is_default.

**roles** — id, key text unique (`super_admin`, `admin`, `operations_manager`), name,
description, is_system bool (system roles can't be deleted).

**permissions** — id, key text unique (e.g. `products.write`), description. Seeded from
`src/server/rbac/permissions.ts` — code is the source of truth; seed upserts.

**role_permissions** — role_id, permission_id; pk(role_id, permission_id).

**staff_members** — user_id pk→user, role_id→roles, is_active, created_by→user.
A user is staff iff a row exists and is_active. Customers have no row.

## Geography

**localities** — id, name, slug unique, type (`block|town|village|locality`), parent_id→
localities null (village→block), district (default 'Ramgarh'), pincodes `text[]`,
description, is_active, sort_order, is_demo bool. Admin-maintained; seed only clearly
marked demo rows (see `docs/08-seed-data.md`).

**delivery_zones** — id, pincode `char(6)` unique, locality_id null, is_serviceable,
cod_available, eta_min_days, eta_max_days, shipping_fee_paise null (override),
notes. Used by the PDP PIN checker and checkout.

## Catalog

**categories** — id, parent_id→categories null (one level of nesting: category →
subcategory), name, slug unique, description, image_url, is_active, sort_order,
seo_title, seo_description. Index (parent_id, sort_order).

**sellers** — id, slug unique, business_name, contact_person, phone, email, description,
story (long text for spotlight), address_line, locality_id→localities, pincode, profile_image_url,
logo_url, status seller_status, verification verification_status, verified_at, is_featured,
is_demo bool, user_id→user null (future seller login). Index (status), (locality_id).

**seller_submissions** — id, business_name, contact_person, phone, email, locality_text,
locality_id null, pincode, product_summary, category_hint, message, image_urls text[],
status submission_status, reviewed_by→user null, reviewed_at, review_notes,
created_seller_id→sellers null, submitter_ip_hash. Rate-limited public form.

**products** — id, slug unique, name, short_description, description (markdown),
category_id→categories (must be leaf or top-level), seller_id→sellers, status
product_status, is_featured, is_bestseller, tags text[], origin_locality_id→localities null,
origin_note text null (only shown when set), specifications jsonb (`[{label,value}]`),
seo_title, seo_description, rating_avg numeric(2,1) default 0, rating_count int default 0,
sold_count int default 0, published_at, archived_at, is_demo bool,
search_vector tsvector GENERATED (setweight name A, tags B, short_description C,
description D). Indexes: GIN(search_vector), GIN(name gin_trgm_ops), (category_id, status),
(seller_id, status), (is_featured) where status='active', (created_at desc).

**product_variants** — every product has ≥1 variant (a "Default" one when no options).
id, product_id (cascade), sku unique, name (e.g. "500 g"), option_values jsonb
(`{"Weight":"500 g"}`), mrp_paise, price_paise (check price ≤ mrp, > 0), weight_grams,
length_mm, width_mm, height_mm, is_default, is_active, sort_order.
Listing price = min active variant price (denormalize `products.min_price_paise`,
`products.max_mrp_paise` updated in the same transaction as variant edits — used for
filters/sort).

**product_images** — id, product_id (cascade), url, alt (required), width, height,
sort_order, is_placeholder bool.

**inventory** — variant_id pk→product_variants (cascade), on_hand int ≥0, reserved int ≥0,
low_stock_threshold int default 5, check (reserved ≤ on_hand), updated_at.
`available = on_hand - reserved` (compute, don't store).

**inventory_movements** — id, variant_id, delta_on_hand int, delta_reserved int, reason
inventory_reason, order_id null, actor_user_id null, note, created_at. Append-only.
Index (variant_id, created_at desc).

## Engagement

**carts** — id, user_id unique null, guest_token text unique null (httpOnly cookie
`tr_cart`), coupon_code null, updated_at. Check exactly one of user_id/guest_token.
Merge guest → user cart on login (sum qty, clamp to available).

**cart_items** — id, cart_id (cascade), variant_id, quantity int 1..20, added_price_paise
(for "price changed" notice only — never used for totals). Unique (cart_id, variant_id).

**wishlists** — id, user_id unique. **wishlist_items** — wishlist_id, product_id, created_at;
pk(wishlist_id, product_id).

**reviews** — id, product_id, user_id, order_item_id null (verified purchase if set),
rating smallint 1..5, title, body, status review_status default pending, moderated_by,
moderated_at. Unique (product_id, user_id). Approve/reject recomputes product rating in
the same transaction. **No seeded reviews** — see seed policy.

**recently viewed** — client-side only (localStorage, max 12 product ids). No table.

## Orders & payments

**orders** — id, order_number text unique (`TR-YYMMDD-XXXX`), idempotency_key uuid unique, user_id→user, status
order_status default placed, payment_method, payment_status order_payment_status,
contact_name, contact_phone, contact_email, shipping_address jsonb (snapshot of
address incl. pincode), delivery_instructions, items_subtotal_paise, discount_paise,
shipping_paise, total_paise (check total = subtotal - discount + shipping, ≥ 0),
coupon_id null, coupon_code null, courier_name, tracking_number, tracking_url,
expected_delivery_date date, internal_notes text, delivery_notes text,
reservation_expires_at null (online payments), placed_at, delivered_at, cancelled_at,
cancel_reason. Indexes: (user_id, created_at desc), (status), (payment_status),
(created_at desc).

**order_items** — id, order_id (cascade), product_id, variant_id, seller_id (snapshot),
product_name, variant_name, sku, image_url, unit_price_paise, unit_mrp_paise, quantity,
line_discount_paise, line_total_paise. Snapshots: never join back to live prices.

**order_status_history** — id, order_id, from_status null, to_status, note (customer
visible), internal_note, actor_user_id null (null = system), actor_type
(`customer|staff|system|gateway`), created_at. Append-only. Index (order_id, created_at).

**payments** — id, order_id, method, status payment_status, amount_paise, currency 'INR',
razorpay_order_id unique null, razorpay_payment_id unique null, razorpay_signature,
failure_code, failure_reason, raw jsonb (gateway payload minus PII), captured_at,
refunded_paise int default 0. One order can have several attempts.

**refunds** — id, order_id, payment_id null, amount_paise, reason, status
(`initiated|processed|failed`), razorpay_refund_id unique null, initiated_by, processed_at.

**webhook_events** — id, provider, event_id text, event_type, payload jsonb, processed_at,
error. Unique (provider, event_id) → idempotency.

**coupons** — id, code citext/uppercase unique, description, type coupon_type, value int
(percent 1..100 or paise), min_order_paise, max_discount_paise null, starts_at, ends_at,
usage_limit null, per_customer_limit null, first_order_only bool, scope coupon_scope,
product_ids uuid[], category_ids uuid[], is_active, times_used int default 0.

**coupon_redemptions** — id, coupon_id, user_id, order_id unique, discount_paise,
created_at. Index (coupon_id, user_id). Released (deleted or marked) if the order is
cancelled before payment.

## Content & settings

**banners** — id, placement banner_placement, title, subtitle, image_url, mobile_image_url,
cta_label, cta_href, starts_at, ends_at, is_active, sort_order.

**store_settings** — single row keyed `key text pk = 'store'` with `value jsonb`, plus rows
for `homepage`, `announcement`, `delivery`, `social`. Shapes defined + validated by zod in
`src/server/validators/settings.ts`:
- `store`: name, tagline, logoUrl, supportEmail, supportPhone, address, gstin?
- `announcement`: { enabled, messages: [{text, href?}] }
- `homepage`: { hero: {...}, sections: [{ key, enabled, title, subtitle, productIds?, categoryIds?, sellerIds? }] } — ordered.
- `delivery`: { flatFeePaise, freeShippingThresholdPaise, defaultEtaDays, codEnabled, codMaxOrderPaise }
- `social`: { instagram?, facebook?, youtube?, whatsapp? }

**content_pages** — id, slug unique (`about`, `faq`, `shipping-policy`, `return-policy`,
`privacy`, `terms`, `contact`), title, body (markdown), seo_title, seo_description,
updated_by. Seed with clearly-marked placeholder text to be replaced by the client.

**collections** (seasonal/campaigns) — id, slug, title, description, image_url,
product_ids uuid[], starts_at, ends_at, is_active, sort_order.

**newsletter_subscribers** — id, email unique, created_at, unsubscribed_at,
consent_ip_hash.

**testimonials** — id, author_name, author_locality, body, is_active, is_demo, sort_order.
Homepage section hidden when no non-demo testimonials exist in production
(see seed policy).

## Notifications & audit

**notifications** — id, user_id, type notification_type, title, body, href, order_id null,
read_at, created_at. Index (user_id, read_at, created_at desc).

**notification_deliveries** — id, notification_id, channel notification_channel, status
delivery_status, provider_message_id, error, attempted_at. "Sent" only when the provider
returned success.

**admin_audit_logs** — id, actor_user_id, action text (`product.update`,
`order.status_change`, `inventory.adjust`, `role.update`, ...), entity_type, entity_id,
before jsonb, after jsonb (redact PII), ip_hash, user_agent, created_at. Append-only;
index (entity_type, entity_id), (actor_user_id, created_at desc).

## Critical transactions (implement in services, test them)

1. **Reserve stock** (checkout): single statement per line
   `UPDATE inventory SET reserved = reserved + $q WHERE variant_id = $v AND on_hand - reserved >= $q RETURNING *`
   → 0 rows = out of stock → rollback whole order with a typed `INSUFFICIENT_STOCK` error
   listing offending lines. Lock order lines by `variant_id` ascending to avoid deadlocks.
2. **Commit stock** (COD placement or Razorpay capture): `on_hand -= q, reserved -= q`,
   movement `order_committed`, `sold_count += q`.
3. **Release stock** (payment failed / reservation expired / cancel before ship):
   `reserved -= q` (or `on_hand += q` if already committed), movement row.
4. **Status change:** validate transition (`docs/05-commerce-flows.md`), update order,
   insert history row, enqueue notification, write audit log — one transaction.

# 04 — Routes & Pages

Folders already exist under `src/app` (with `.gitkeep`). Delete the `.gitkeep` when you
add the real `page.tsx`. All `params`/`searchParams` are **async** in Next 16.

## Storefront — `src/app/(store)` (layout: AnnouncementBar, SiteHeader, Footer, MobileBottomNav)

| Route | Render | Purpose / key data |
|---|---|---|
| `/` | static + tag revalidate | Homepage sections driven by `store_settings.homepage` |
| `/shop` | dynamic (searchParams) | All active products, filters + sort + pagination (URL state) |
| `/categories` | static | Category tree with images and counts |
| `/categories/[slug]` | dynamic | Same listing as /shop scoped to category (+ subcategory chips) |
| `/products/[slug]` | static per product, tag revalidate | PDP; `generateMetadata`, JSON-LD `Product` |
| `/sellers` | static | Seller directory, filter by locality, verified first |
| `/sellers/[slug]` | static | Seller profile + story + products |
| `/localities/[slug]` | static | "Shop by block/locality" — products whose origin or seller is there |
| `/search?q=` | dynamic | Full-text results + suggestions + empty state |
| `/cart` | dynamic | Cart, coupon, totals from server |
| `/checkout` | dynamic, auth required | Address, contact, payment method, place order |
| `/checkout/success?order=` | dynamic, auth | Confirmation; reads real order + payment status |
| `/wishlist` | dynamic, auth | Wishlist grid |
| `/sell-with-us` | static + action | Public seller/product submission form |
| `/about`, `/contact`, `/faq`, `/shipping-policy`, `/return-policy`, `/privacy`, `/terms` | static | From `content_pages`; contact has a rate-limited form |

## Auth — `src/app/(auth)`

`/login`, `/register`, `/forgot-password`, `/reset-password?token=` — support
`?next=` redirect (validate it's a relative path).

## Account — `src/app/account` (layout requires session; side nav desktop, list mobile)

`/account` (overview: recent orders, default address, notifications count),
`/account/profile`, `/account/addresses`, `/account/orders`, `/account/orders/[id]`
(timeline, items, payment, invoice, cancel/return actions), `/account/notifications`.
Mobile bottom-nav "Orders" → `/account/orders`.

## Admin — `src/app/admin` (layout calls `requireStaff()`; each page calls `assertCan(...)`)

| Route | Permission |
|---|---|
| `/admin` | `dashboard.view` |
| `/admin/products`, `/new`, `/[id]` | `products.read` / `products.write` |
| `/admin/categories` | `categories.write` |
| `/admin/orders`, `/[id]` | `orders.read` / `orders.update_status`, `orders.refund` |
| `/admin/customers`, `/[id]` | `customers.read` (PII fields need `customers.read_pii`) |
| `/admin/sellers`, `/[id]` | `sellers.write` |
| `/admin/submissions` | `sellers.write` |
| `/admin/inventory` | `inventory.read` / `inventory.adjust` |
| `/admin/coupons` | `coupons.write` |
| `/admin/reviews` | `reviews.moderate` |
| `/admin/banners` | `content.write` |
| `/admin/content` (homepage, pages, collections, testimonials, announcement) | `content.write` |
| `/admin/localities` (+ delivery zones tab) | `localities.write` |
| `/admin/users` (staff) | `staff.manage` |
| `/admin/roles` | `roles.manage` |
| `/admin/settings` | `settings.write` |
| `/admin/audit-logs` | `audit.read` |

## API route handlers — `src/app/api`

| Route | Method | Notes |
|---|---|---|
| `/api/auth/[...all]` | GET/POST | Better Auth `toNextJsHandler` |
| `/api/payments/razorpay/webhook` | POST | Raw body, HMAC verify, idempotent via `webhook_events` |
| `/api/uploads` | POST | Staff only; returns blob client token / stores file; validates mime + size (≤ 5 MB, jpg/png/webp/avif) |
| `/api/search/suggest?q=` | GET | ≤ 8 suggestions (products, categories, sellers); rate limited; cacheable 60s |
| `/api/admin/orders/export` | GET | CSV stream; `orders.export`; filters mirror list page |
| `/api/cron/expire-reservations` | GET | `Authorization: Bearer CRON_SECRET`; release expired online-payment reservations |

Invoices: `/account/orders/[id]/invoice` and `/admin/orders/[id]/invoice` — printable HTML
page with `@media print` styles (PDF via browser print). Owner/staff check enforced.

## Root files

`src/app/sitemap.ts` (products, categories, sellers, localities, content pages),
`src/app/robots.ts` (disallow `/admin`, `/account`, `/checkout`, `/cart`, `/api`),
`src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`,
`src/proxy.ts` (optimistic auth redirect for `/account`, `/admin`, `/checkout`, `/wishlist`).

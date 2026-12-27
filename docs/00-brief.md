# Ramgarh की Tokrie — Original Product Brief (source of truth)

> This is the client brief, kept verbatim-in-substance. Other docs in `/docs` turn it into
> concrete decisions. If a doc conflicts with this brief, the brief wins on **what** to build;
> the docs win on **how** (stack, schema, naming).

## 1. Product Vision

**Product name:** Ramgarh की Tokrie
**Tagline:** Ramgarh ka apna local bazaar.

A digital marketplace for products from Ramgarh district, Jharkhand, India. It helps local
businesses, artisans, farmers, producers and small vendors sell online, and lets customers
discover and buy them conveniently. It must feel like a modern, trustworthy, premium Indian
e-commerce experience with a distinct local identity — not a generic Shopify clone.

Scope: public storefront; catalog with categories, search, filters; product detail pages;
customer registration/login; cart and checkout; online payment + Cash on Delivery; order
placement and tracking; customer account and order history; comprehensive admin dashboard;
product, category, inventory, customer, order management; content management for banners,
featured products and marketplace information.

## 2. Inspect before building

Greenfield repo (scaffolded Next.js 16). Reuse the scaffold; do not swap the stack.
Do not stop at a plan, mockup or static frontend — build the working application.

## 3. Design direction

Exceptional UI/UX is the top requirement. Professionally designed Indian commerce startup,
not an admin template or AI-generated landing page.

Inspiration: modern Indian D2C brands, premium local marketplaces, editorial commerce, warm
Indian retail; clean, minimal, strong hierarchy.

Starting tokens: forest green `#174C37`, dark green `#103727`, warm cream `#FAF7EF`,
terracotta `#D97745`, soft beige `#EFE8D9`, text `#252923`, muted text `#777A70`.

Principles: mobile-first; excellent desktop/tablet/mobile; strong product photography;
spacious consistent spacing; thoughtful radii; subtle shadows/borders; smooth transitions and
micro-interactions; empty, loading-skeleton and error states; clear typography; consistent
iconography (Lucide); accessible colours, labels, keyboard nav. Do not overcrowd.

Avoid: gradient-heavy AI look, heavy glassmorphism, needless animation, huge rounded cards
everywhere, inconsistent spacing, emoji as icons, decoration that hurts usability.

## 4. Public storefront

- **Announcement bar** — admin-managed text + visibility (local products, offers, delivery
  info, new arrivals).
- **Navigation** — desktop: logo, Home, Shop, Categories, Local Sellers, About Us, Search,
  Account, Wishlist, Cart. Mobile: compact header (logo, search, cart with qty badge) +
  bottom nav (Home, Categories, Wishlist, Orders, Account). All links functional.
- **Hero** — editorial. Copy: "Discover the Taste and Treasures of Ramgarh." / "Explore
  products made, grown, and crafted by local businesses and communities." CTAs: Explore
  Products, Discover Local Sellers. Replaceable imagery; no stock images misrepresenting
  local producers.
- **Homepage sections:** hero; shop by category; featured local products; bestsellers;
  recently added; products from local sellers; local business & artisan spotlight; seasonal
  collections; why shop with Ramgarh की Tokrie; customer testimonials; newsletter; footer.
  Configurable from admin where practical.

## 5. Catalog and discovery

- **Listing:** grid, image, name, price, discounted price, origin/locality, seller,
  availability, wishlist, add to cart, badges (New, Bestseller, Limited Stock).
- **Categories:** category + subcategory. Starting set: Food and Groceries; Local Produce and
  Agriculture; Traditional Foods and Snacks; Handicrafts and Handmade Products; Clothing and
  Textiles; Home and Lifestyle; Forest and Natural Products; Gifts and Special Collections;
  Other Local Products. Admin can create, edit, reorder, delete.
- **Filters:** category, subcategory, price range, availability, seller, rating, discount,
  locality; sort newest, popularity, price asc, price desc. Mobile filter drawer.
- **Search:** name, category, seller, keywords/description; suggestions; recent searches;
  empty states; clear action. Against real DB records.

## 6. Product detail page

Zoomable gallery; title; price, original price, discount; stock; description; specs;
category; seller info; origin/locality; quantity; Add to Cart; Buy Now; Wishlist; PIN code
delivery check; estimated delivery (when rules exist); reviews and ratings; related products;
recently viewed. Show local-origin info **only** when backed by product/seller records.

## 7. Cart and checkout

Cart: add, remove, change qty, images, prices, line subtotals, discounts, shipping, coupons,
final payable, continue shopping, checkout. Persist for logged-in users; guest cart if
practical. Server validates stock and price before checkout.

Checkout: customer info, address, phone, PIN code, delivery instructions, summary, coupon,
shipping, payment method, confirmation. Razorpay (UPI/online) + COD; payment status tracking;
failure handling; confirmation. No fake "paid" without a gateway: sandbox integration +
documented env vars. Totals computed on the backend only.

## 8. Customer account

Register, login, logout, forgot password, profile, mobile number, saved addresses, wishlist,
cart, order history, order detail, track order, cancel eligible orders, return/refund
request, payment info, invoice download.

Order status flow: Order Placed → Order Confirmed → Processing → Packed → Shipped → Out for
Delivery → Delivered. Extra: Cancellation Requested, Cancelled, Return Requested, Returned,
Refund Initiated, Refunded.

Tracking timeline from real backend history: current status, timestamp per update,
description, courier, tracking ID/URL, expected delivery date.

## 9. Admin panel (`/admin`)

Server-side authn + authz (hiding links is not security).

- **Dashboard:** total orders, revenue, today's orders, pending, delivered, customers,
  products, low-stock, out-of-stock, bestsellers, recent orders, recent registrations.
  Charts: revenue over time, orders over time, category performance, top sellers. Real data.
- **Products:** add, edit, delete/archive, multi-image upload, name, description, SKU,
  regular price, selling price, stock, low-stock threshold, category/subcategory, seller,
  specs, weight/dimensions, variants, origin, visibility, featured, bestseller, tags, SEO.
  Search, filters, sort, pagination, bulk ops.
- **Categories:** CRUD, images, subcategories, order, enable/disable.
- **Orders:** list, search by ID, filter by date/customer/payment status/order status,
  detail, update status, internal notes, delivery notes, tracking number, courier, ETA,
  cancel, return/refund workflows, invoices, CSV export. Every status change → history row
  with timestamp and actor.
- **Customers:** list, search, profile, orders, contact (where authorized), account status,
  total spend and order count. No unnecessary PII exposure.
- **Inventory:** current, reserved, available, low/out-of-stock alerts, adjustments, movement
  history, reason, responsible admin. No overselling — atomic stock ops.
- **Coupons:** percentage, fixed, min order, max cap, start/expiry, usage limit, per-customer
  limit, product-specific, category-specific, first-order. Server-side validation.
- **Sellers:** name, contact person, phone, email, description, address, locality/block,
  PIN, profile image, logo, products, verification, active status. Public seller profiles.
  Fulfilment central in v1; model ready for future seller dashboards.
- **Settings/content:** store name, logo, contact, socials, announcement bar, hero, promo
  banners, featured categories/products, section visibility, delivery info, return policy,
  privacy, terms, about.
- **Roles:** Super Admin (all); Admin (products, categories, customers, orders, sellers,
  content); Operations Manager (orders, delivery tracking, operational inventory).
  Maintainable permissions; audit log of critical admin activity.

## 10. Local identity

Section "Made in Ramgarh. Found on Tokrie." Shop by locality/block; local producers; artisan
and business profiles; featured local brands; origin labels; business stories; community
campaigns. Geography fields: district, block, village, town/locality, PIN — editable records,
no hardcoded/inaccurate data. Public "submit your business/product" form; admin approves
before anything is public.

## 11. Backend

Entities: Users, UserAddresses, Roles, Permissions, Products, ProductImages, ProductVariants,
Categories, Sellers, SellerSubmissions, Localities, Carts, CartItems, Wishlists,
WishlistItems, Orders, OrderItems, OrderStatusHistory, Payments, Coupons, CouponRedemptions,
Inventory, InventoryMovements, Reviews, Banners, StoreSettings, Notifications,
AdminAuditLogs. Constraints, indexes, timestamps, transactions.

Requirements: server-side validation, secure auth, authorization checks, password hashing,
rate limiting, secure sessions, OWASP protections, consistent API errors, transactions,
migrations, no hardcoded secrets, env validation, logging. Image storage must not rely on a
local filesystem in production.

## 12. Code quality

Reusable components, clear FE/BE separation, strong types, no needless `any`, maintainable
structure, meaningful errors, reusable form validation, loading/empty states, **no dead
buttons or placeholder actions presented as finished**.

## 13. Notifications

Account created, order placed, payment successful, confirmed, packed, shipped, delivered,
cancelled, refund updates. In-app first + transactional email where configured. SMS and
WhatsApp configurable for later. Never claim a message was sent unless it was.

## 14. SEO, performance, a11y

SEO URLs, dynamic metadata, Product structured data, Open Graph, sitemap, robots, canonicals,
optimized/lazy/responsive images, fast navigation, semantic HTML, labels, keyboard nav, ARIA,
visible focus. Strong Core Web Vitals.

## 15. Security and reliability

Never trust client totals or stock; revalidate price/discount at checkout; no duplicate
payment processing; verify webhooks; server-protected admin; customers cannot see others'
orders; no unauthorized product/inventory changes; transactions for checkout/stock; rate
limits; no secret/PII leaks; auditable order history. Clear recovery for payment errors,
inventory conflicts, network interruptions.

## 16. Seed data

Categories, demo sellers, demo products, placeholder imagery, sample customers, orders in
several statuses, banners, settings. All demo content clearly marked as demo. Never invent
real Ramgarh businesses, endorsements, origins, testimonials or reviews. Document how to
replace demo content with real data.

## 17. Routes

See `docs/04-routes.md`.

## 18. Phases

Foundation → Storefront → Commerce → Admin → Quality and Launch. See `docs/10-roadmap.md`.

## 19. Acceptance criteria

1. Customer can register and log in.
2. Customer can browse products and categories.
3. Search and filters return real matching products.
4. Customer can view complete product details.
5. Customer can add, update, remove cart items.
6. Customer can complete checkout with an enabled payment method.
7. Order is created correctly.
8. Payment status is recorded and verified.
9. Stock is updated safely.
10. Customer can view order history.
11. Customer can track an order using real status history.
12. Admin can securely log in.
13. Admin can create, edit, archive products.
14. Admin can manage categories and sellers.
15. Admin can manage orders and update tracking status.
16. Inventory updates are reflected in the storefront.
17. Admin analytics come from real DB records.
18. Admin permissions are enforced server-side.
19. Works on mobile and desktop.
20. No primary action is a decorative/non-functional button.

Automated tests for auth, authorization, cart, checkout, order, payment, inventory.

## 20. Deliverables

Working app; source; schema + migrations; seed script; `.env.example`; setup, DB, payment
gateway, admin creation instructions; deployment guide; implemented-features list;
integrations needing credentials; known limitations and launch tasks; polished README.

**Final instruction:** think like a founder building the primary digital marketplace for a
whole district. Trust, simplicity, discoverability, conversion, ease of administration. Do
not compromise on UI/UX. Build the real functional app with persistent data.

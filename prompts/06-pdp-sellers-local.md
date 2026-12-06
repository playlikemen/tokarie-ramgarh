# Phase 06 — Product page, sellers, local discovery, wishlist, content pages

## Read
`docs/00-brief.md` §6 and §10, `docs/02-database-schema.md` (reviews, sellers, localities, delivery_zones, content_pages), `docs/05-commerce-flows.md`, `docs/07-security-quality.md` (SEO).

## Tasks
1. `/products/[slug]`: `ProductGallery` (thumbnails, swipe on mobile, zoom on hover/tap, keyboard), title, rating summary, price block, variant selector (updates price/stock via variant data), stock state, quantity stepper, Add to Cart and Buy Now (cart is built in phase 07 — keep both hidden behind the same prop as `ProductCard` until then; never render them disabled or fake), wishlist toggle, `PincodeChecker` (server action against `delivery_zones`, honest copy, ETA only when the zone has it), description (sanitised markdown), specifications table, category breadcrumb, seller card, origin label only when `origin_locality_id` is set, reviews list (approved only) + write-review form (signed-in; verified-purchase badge when linked to a delivered order item; goes to moderation), related products (same category, exclude self), recently viewed (localStorage, client island).
2. `generateMetadata` + Product and Breadcrumb JSON-LD (aggregateRating only with real approved reviews).
3. Wishlist: `services/wishlist.ts`, actions toggle/list, `/wishlist` page, heart buttons across cards (signed-out → login with `next`). Turn on the ProductCard wishlist prop.
4. `/sellers` directory (verified first, filter by locality) and `/sellers/[slug]` (logo, story, locality, verification badge, products grid). Inactive sellers 404.
5. `/localities/[slug]`: locality intro + products by origin or seller in that locality. Homepage/footer "Shop by locality" links only to localities that have products.
6. `/sell-with-us`: public submission form (zod, honeypot field, rate limit, optional image upload deferred to admin), success state explains review process. Writes `seller_submissions`.
7. Content pages (`(content)/*`) rendered from `content_pages` with sanitised markdown. Contact page form (rate-limited) creates a notification for staff (in-app) and emails support if configured.

## Done when
PDP fully works for every seeded product incl. out-of-stock and multi-variant ones. PIN checker gives honest answers. Reviews go to moderation. Seller and locality pages work. `/verify` + `/ui-review` pass.

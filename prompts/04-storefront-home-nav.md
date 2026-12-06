# Phase 04 — Storefront chrome and homepage

## Read
`docs/00-brief.md` §4 and §10, `docs/03-design-system.md`, `docs/04-routes.md`, `docs/02-database-schema.md` (content and settings tables). Next docs: caching / `cacheTag` / `revalidateTag`, `next/image`.

## Tasks
1. Read services (`src/server/services/`): `settings.ts` (typed getters validated by zod, cached with tag `settings`), `catalog.ts` read functions needed by the homepage (featured, bestsellers, newest, by seller, categories with counts — active and non-archived only, with min price and availability), `sellers.ts` (featured verified sellers), `collections.ts`, `testimonials.ts`.
2. `AnnouncementBar` (from settings; rotating messages without auto-motion if reduced-motion; dismiss stored in a cookie for the session).
3. `SiteHeader`: desktop nav (Home, Shop, Categories mega-menu from DB, Local Sellers, About Us), search trigger (opens `SearchCommand`, wired in phase 05 — until then the trigger links to `/search`), account menu (signed-in aware), wishlist, cart with live count. Sticky, condensed on scroll.
4. `MobileBottomNav` (Home, Categories, Wishlist, Orders, Account) with active state; compact mobile header (logo, search, cart badge).
5. `Footer`: store contact from settings, policy links, categories, social links, newsletter form (real action: insert `newsletter_subscribers`, rate-limited, honest success message), "Made in Ramgarh. Found on Tokrie." band.
6. Homepage `(store)/page.tsx` rendering sections in the order and visibility set in `settings.homepage`: hero (editorial, asymmetric, copy from the brief, CTAs to `/shop` and `/sellers`), shop by category, featured, bestsellers, recently added, products from local sellers, artisan spotlight (seller story), seasonal collection, why shop with us (4 honest points: local makers, secure payment, COD, direct support — no unverifiable claims), testimonials (hidden when only demo rows exist in production), newsletter.
7. `ProductCard` (image 4:5, badges New/Bestseller/Limited stock/Demo, seller, price with MRP and % off, availability, wishlist button, add to cart). Until phase 06/07 build wishlist and cart, render those two controls only behind a prop that is off — no dead buttons.
8. Loading skeletons for every section. Empty states when a section has no data (hide section on homepage instead of showing empty).

## Done when
Homepage renders seeded data, looks premium at 360 / 768 / 1280, Lighthouse mobile perf ≥ 85 locally, all nav links reach real routes (placeholder `page.tsx` with a proper "Coming in phase X" is not allowed — if a route is not built, do not link it yet and note it in PROGRESS). `/verify` + `/ui-review` pass.

# Phase 05 — Catalog, filters and search

## Read
`docs/00-brief.md` §5, `docs/05-commerce-flows.md` (Search section), `docs/04-routes.md`, `docs/03-design-system.md`.

## Tasks
1. `services/catalog.ts` `listProducts(filters)`: one parameterised Drizzle query for category (incl. children), subcategory, price range (on `min_price_paise`), in-stock, seller, min rating, min discount %, locality (product origin or seller locality), sort (newest, popular = `sold_count`, price asc/desc, relevance when `q`), pagination (24 per page) and total count. Facet counts for categories and sellers in the current result set. Zod-validate URL params.
2. `/shop` and `/categories/[slug]`: filter sidebar (desktop) and `FilterDrawer` (mobile sheet with apply / clear), active filter chips, `SortSelect`, results count, pagination with real links (SEO-friendly). URL is the only state.
3. `/categories`: category tree with images and product counts.
4. `services/search.ts`: FTS + trigram fallback per the doc. `/search?q=` page with results, "did you mean" from trigram, related categories, empty state with suggestions.
5. `/api/search/suggest`: grouped suggestions (products, categories, sellers), rate-limited, 60s cache headers.
6. `SearchCommand` sheet: debounced typeahead, keyboard navigation, recent searches in localStorage (max 8, clearable), clear button, Enter goes to `/search?q=`.
7. Tests: unit for filter param parsing; integration for search ranking (exact name beats description match), typo fallback, filters combine with AND, archived/draft never returned.

## Done when
Every filter changes results correctly against seeded data. Search finds products by name, category, seller and description words. Mobile drawer works with keyboard and screen reader. `/verify` + `/ui-review` pass.

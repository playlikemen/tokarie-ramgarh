# Phase 10 — Admin products, categories, inventory

Use the `/new-admin-module` workflow for each module.

## Read
`docs/06-admin-rbac.md`, `docs/02-database-schema.md` (catalog, inventory), `docs/05-commerce-flows.md` (inventory admin).

## Tasks
1. **Products list** `/admin/products`: search (name, SKU, tag), filters (status, category, seller, stock state, featured, bestseller, demo), sort, pagination, bulk actions (publish, archive, feature/unfeature, set category). Thumbnail, price range, stock badge, status.
2. **Product form** `/admin/products/new` and `/[id]`: sections Basics (name, slug with auto + edit, short description, description markdown with preview), Organisation (category/subcategory, seller, tags, origin locality + note, visibility/status, featured, bestseller), Variants (add/remove/reorder, option values, SKU, MRP, price, weight, dimensions, default), Inventory (per-variant on-hand initial value + low-stock threshold — later changes go through inventory adjustments), Media (multi upload, reorder, alt text required, primary image), Specifications (label/value rows), SEO (title, description with length counters, preview). Sticky save bar, dirty warning. Saving updates `min_price_paise` / `max_mrp_paise` in the same transaction, revalidates tags, writes audit with before/after (price changes visible).
3. Archive vs delete: products with orders can only be archived. Restore from archive.
4. **Categories** `/admin/categories`: tree view, create/edit (name, slug, parent, image, description, SEO), drag or up/down reorder (persist `sort_order`), enable/disable, delete only when empty (else explain why).
5. **Inventory** `/admin/inventory`: table of variants with on-hand, reserved, available, threshold, state; filters low/out of stock; adjust dialog (delta or set-to, reason, note) using the atomic service; movement history per variant (who, when, why, order link). Low-stock count badge in the sidebar.
6. Tests: ops manager cannot create/edit products (FORBIDDEN) but can adjust inventory; adjustment can't push on-hand below reserved; archived product disappears from storefront listing and PDP returns 404 (or "no longer available" page with related items); price edit is reflected in the next cart quote.

## Done when
Acceptance criteria 13, 14 (categories), 16 pass in the browser. `/verify` + `/ui-review` pass.

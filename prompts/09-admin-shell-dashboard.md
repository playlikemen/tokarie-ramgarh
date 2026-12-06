# Phase 09 — Admin shell and dashboard

## Read
`docs/06-admin-rbac.md`, `docs/00-brief.md` §9 (dashboard), `docs/03-design-system.md` (admin notes). Load the `dataviz` guidance if your tools have it; otherwise keep charts minimal and labelled.

## Tasks
1. Finish `AdminShell`: collapsible sidebar grouped (Overview, Catalog, Sales, Customers, Marketplace, Content, Settings), items filtered by permission, mobile sheet nav, breadcrumb top bar, global admin search (orders by number, products by name/SKU, customers by email/phone — results respect permissions and PII masking).
2. Shared admin primitives: `DataTable` (server pagination, sort, filter, bulk-select via URL params), `StatCard` (value + delta vs previous period), `ChartCard`, `FormSection`, `ConfirmDialog`, `ImageUploader` (uses `/api/uploads`, built here with `StorageProvider`: Vercel Blob in prod, dev adapter writing to `public/uploads` only in development).
3. `services/analytics.ts`: SQL aggregates for every metric in the brief with a date range: total orders, revenue (paid only), today's orders (IST), pending, delivered, customers, products, low-stock, out-of-stock, bestsellers, recent orders, recent registrations, revenue by day, orders by day, revenue by category, top products.
4. `/admin` dashboard: range picker (7 / 30 / 90 days / custom), stat cards, charts (recharts, lazy, accessible table fallback), recent orders and low-stock lists linking to detail pages. Empty states with no fake series.
5. Tests: analytics numbers match hand-computed values on a fixed fixture; ops manager can view dashboard but not hidden nav targets; non-staff get 404 on `/admin`.

## Done when
Dashboard numbers equal SQL checks on seeded data. Admin shell works on mobile. `/verify` + `/ui-review` pass.

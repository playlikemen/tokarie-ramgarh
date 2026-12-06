# Phase 12 — Sellers, submissions, localities, content, settings, staff, roles, audit

## Read
`docs/00-brief.md` §9 G–I and §10, `docs/06-admin-rbac.md`, `docs/02-database-schema.md` (sellers, geo, content, settings, audit), `docs/08-seed-data.md`.

## Tasks
1. **Sellers** `/admin/sellers` + `/[id]`: CRUD with all brief fields, logo/profile upload, locality picker, verification (verify / reject with note, `verified_at`), active/inactive (inactive hides seller page and their products from storefront — confirm dialog states the impact), featured flag, product list.
2. **Submissions** `/admin/submissions`: queue, detail, approve (creates a pending seller pre-filled, links `created_seller_id`) or reject with note. Nothing public until a seller is active.
3. **Localities** `/admin/localities`: tree (district → block → village/town), CRUD, pincodes, active flag, demo badge. Tab **Delivery zones**: CRUD by PIN (serviceable, COD, ETA min/max, fee override), CSV import of PIN rows.
4. **Content** `/admin/content`: tabs Homepage (section order via up/down, enable/disable, titles, pick products/categories/sellers per section, hero copy and image), Announcement bar, Pages (markdown editor with preview for about/faq/policies/terms/privacy/contact), Collections, Testimonials. Dashboard warning that lists any remaining `[[REPLACE BEFORE LAUNCH]]` content.
5. **Banners** `/admin/banners`: CRUD with placement, desktop + mobile images, CTA, schedule, order.
6. **Settings** `/admin/settings`: store details, logo, contact, social, delivery rules (flat fee, free threshold, COD enabled + max, return window days), and a read-only Integrations panel showing which `features` are configured (never show secret values).
7. **Staff** `/admin/users`: invite or promote an existing user to a role, deactivate staff, cannot remove the last super admin. **Roles** `/admin/roles`: permission matrix editor for non-system roles plus create custom role; system role `super_admin` locked.
8. **Audit logs** `/admin/audit-logs`: filter by actor, action, entity, date; before/after diff view (redacted).
9. All mutations revalidate the right cache tags so the storefront updates immediately.
10. Tests: last super admin cannot be removed; custom role permissions are enforced; inactive seller's products vanish from listings; content edit shows on homepage after revalidation.

## Done when
Acceptance criterion 14 (sellers) and 18 hold. A non-technical admin can run the store without touching code. `/verify` + `/ui-review` pass.

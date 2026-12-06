# 06 — Admin Panel, RBAC & Audit

## Permission catalogue — `src/server/rbac/permissions.ts` (source of truth)

```ts
export const PERMISSIONS = [
  "dashboard.view",
  "products.read", "products.write", "products.delete",
  "categories.write",
  "inventory.read", "inventory.adjust",
  "orders.read", "orders.update_status", "orders.edit_shipping", "orders.refund", "orders.export",
  "customers.read", "customers.read_pii", "customers.manage_status",
  "sellers.write", "localities.write",
  "coupons.write", "reviews.moderate",
  "content.write", "settings.write",
  "staff.manage", "roles.manage", "audit.read",
] as const;
export type Permission = (typeof PERMISSIONS)[number];
```

Default role → permission mapping (seeded; `super_admin` editable only by itself, cannot
lose `roles.manage`):

| Permission group | super_admin | admin | operations_manager |
|---|:-:|:-:|:-:|
| dashboard.view | ✓ | ✓ | ✓ |
| products.* , categories.write | ✓ | ✓ | read only |
| inventory.read / adjust | ✓ | ✓ | ✓ / ✓ |
| orders.read / update_status / edit_shipping | ✓ | ✓ | ✓ |
| orders.refund / export | ✓ | ✓ | – / ✓ |
| customers.read / read_pii / manage_status | ✓ | ✓ / ✓ / ✓ | – / shipping contact via order only / – |
| sellers.write, localities.write | ✓ | ✓ | – |
| coupons.write, reviews.moderate, content.write | ✓ | ✓ | – |
| settings.write | ✓ | – | – |
| staff.manage, roles.manage, audit.read | ✓ | – / – / ✓ | – |

## Guards — `src/server/auth/guards.ts`, `src/server/rbac/can.ts`

```ts
getSession(): Promise<Session | null>           // cached per request (React cache)
requireUser(): Promise<SessionUser>              // redirect('/login?next=') in pages; throw AuthError in actions
requireStaff(): Promise<StaffContext>            // {user, role, permissions:Set<Permission>}; notFound() for non-staff (don't reveal /admin exists)
can(ctx, perm): boolean
assertCan(ctx, perm): void                       // throws ForbiddenError → mapped to 403 / ActionResult FORBIDDEN
```

- Suspended users (`user.status = suspended`) are signed out and blocked at
  `requireUser`.
- Staff permissions loaded once per request from `staff_members → role_permissions`.
- Admin nav items declare their required permission; the sidebar filters by `can()` —
  this is UX only, every page/action re-checks.

## Audit log — `src/server/services/audit.ts`

`audit(tx, ctx, { action, entityType, entityId, before?, after? })` called **inside** the
same transaction as the mutation. Redact: password hashes, tokens, full phone (keep last
4), email local-part (keep first 2 chars), address lines. Must cover: product
create/update/archive/delete, price changes, inventory adjustments, order status
changes, refunds, coupon CRUD, seller verify/status, submission approve/reject, content
and settings changes, staff/role changes, customer status changes, review moderation.

## Admin UX standards

- `AdminShell`: forest sidebar (collapsible, icon + label), top bar with search (orders by
  number, products by name/SKU, customers by email/phone — permission aware), user menu.
- Lists: `DataTable` with URL-driven `page`, `pageSize (20/50/100)`, `sort`, filters;
  sticky header; bulk actions (products: publish, archive, feature, set category; orders:
  export selected, mark packed). Server-side pagination always.
- Forms: sectioned (Basics, Pricing & variants, Inventory, Media, Organisation, SEO),
  sticky save bar, dirty-state warning on navigation, inline zod errors, server error
  summary at top.
- Destructive actions use `ConfirmDialog` stating the consequence. Products with orders
  can only be archived, never hard-deleted.
- Dashboard: date-range picker (7d / 30d / 90d / custom), StatCards with delta vs previous
  period, charts via `recharts` (lazy). All numbers from SQL aggregates in
  `services/analytics.ts`; revenue = sum `total_paise` where `payment_status = paid`
  (COD counted when paid). Empty-state charts when no data — never fake series.

## Order detail page (`/admin/orders/[id]`)

Header (number, status badge, payment badge, placed date) · items with snapshots ·
customer & shipping address (masked unless `customers.read_pii`) · payment attempts ·
status changer (only valid next statuses, required note for cancel/return/refund) ·
shipping card (courier, tracking no., URL, ETA) · internal notes (staff-only) vs delivery
notes (customer-visible) · full history timeline with actor names · invoice link ·
refund panel (`orders.refund`).

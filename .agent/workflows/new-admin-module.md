---
description: Build one admin CRUD module end to end (permission, validators, service, actions, list, form, audit)
---

1. Ask for or infer the entity and its permission key from `docs/06-admin-rbac.md`. Read its table in `docs/02-database-schema.md`.
2. Validators: add zod schemas in `src/server/validators/<entity>.ts` (create, update, list filters).
3. Service: `src/server/services/<entity>.ts` with list (server pagination, sort, filters), get, create, update, archive/delete. Each mutation runs in a transaction and calls `audit()`.
4. Actions: `src/server/actions/admin/<entity>.ts` — zod parse → `requireStaff()` → `assertCan()` → service → `revalidateTag()` → `ActionResult`.
5. Pages: `src/app/admin/<entity>/page.tsx` (DataTable, URL-driven filters) and the form page or sheet. Page calls `assertCan()` too.
6. States: loading skeleton, empty state with a create action, error boundary, confirm dialog for destructive actions.
7. Tests: one integration test proving a role without the permission gets `FORBIDDEN`, and one proving the happy path writes an audit row.
8. Run `/verify`.

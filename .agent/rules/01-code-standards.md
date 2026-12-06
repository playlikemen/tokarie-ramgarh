---
trigger: always_on
---

# Code standards

- Layering: `app/` (routes, UI) → `server/actions` (thin: zod → auth → service → revalidate) → `server/services` (business rules, transactions) → `server/db`. Pages never import `server/db` directly.
- Every file in `src/server/**` starts with `import "server-only";`.
- Cross-boundary results use `ActionResult<T>` (`{ ok: true, data } | { ok: false, error: { code, message, fieldErrors? } }`). Do not throw raw errors to the client.
- Money: integer paise (`*_paise`). Format with `formatINR()` from `src/lib/money.ts` only at render.
- Validation: one zod schema per input in `src/server/validators`, reused by client forms and server actions. Objects are `.strict()`.
- No `any`. No `// @ts-ignore`. `as` casts only at trust boundaries with a comment.
- Components: Server Components by default; `"use client"` only for interactive leaves. Keep client bundles small.
- Every data view has loading, empty and error states.
- Name things after the domain: `placeOrder`, `reserveStock`, `transitionOrderStatus` — not `handleSubmit2`.
- No commented-out code, no TODOs without a matching `PROGRESS.md` note.

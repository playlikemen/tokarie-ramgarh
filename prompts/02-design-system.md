# Phase 02 — Design system, shared components, layouts

## Read
`docs/03-design-system.md` (all of it), `docs/04-routes.md` (layouts), `.agent/rules/02-design-ui.md`. Next docs: `next/font`, `next/image`, layouts, `loading.tsx`, `error.tsx`. Use the `impeccable`-level bar: this must look like a funded Indian D2C brand, not a template.

## Tasks
1. Replace `src/app/globals.css` with Tailwind v4 `@theme` tokens from the design doc (colours, fonts, radii, shadows, type scale), base styles, focus ring, reduced-motion handling. Remove the scaffold's dark-mode and Geist setup.
2. Fonts in `src/app/layout.tsx` via `next/font/google`: Young Serif (display), Mukta (body, latin + devanagari). Root metadata with title template.
3. `pnpm dlx shadcn@latest init` (CSS variables mapped to our tokens, `src/components/ui`). Add: button, input, textarea, label, select, checkbox, radio-group, switch, dialog, sheet, dropdown-menu, popover, command, tabs, table, badge, skeleton, separator, tooltip, sonner, form-free pieces you need. Restyle each to our tokens.
4. Shared components from the design doc's list (`Logo` as SVG wordmark + basket mark, `Price`, `Badge` variants incl. `Demo`, `StatusBadge`, `Rating`, `QuantityStepper`, `EmptyState`, `ErrorState`, skeletons, `Pagination`, `Breadcrumbs`, `SectionHeader`, `Field`).
5. Placeholder art: 6–8 on-brand SVGs in `public/images/placeholders/` (woven-basket / sal-leaf motifs, beige + forest), each with a small "Sample image" mark. A `TokriPattern` inline SVG component.
6. Layout shells (UI only, data wiring comes later): `(store)/layout.tsx` with slots for AnnouncementBar, SiteHeader, Footer, MobileBottomNav (static links that point to real routes); `(auth)/layout.tsx` (split layout: form + brand panel); `account/layout.tsx` (nav); `admin/layout.tsx` calling `requireStaff()` with `AdminShell` (sidebar items declare permissions and are filtered by `can()`).
7. Root `not-found.tsx`, `error.tsx`, `global-error.tsx` in brand style.
8. A dev-only `/dev/styleguide` page (guarded by `NODE_ENV !== 'production'` → `notFound()`) showing every token and component in all states.

## Done when
Styleguide renders all components at 360 / 768 / 1280. No default shadcn zinc look remains. Contrast checked (AA) for text tokens. `/verify` and `/ui-review` pass.

## Don't
Use gradients, glassmorphism, emoji. Add components nobody uses.

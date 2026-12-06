# 03 — Design System

Goal: a warm, editorial, premium Indian D2C feel that is clearly *of Ramgarh* — not a
template, not AI-slop. Restraint over decoration. Photography does the heavy lifting.

## Personality

- **Warm, grounded, trustworthy.** Like a well-run local store with great shelving.
- **Editorial.** Big confident serif headlines, generous whitespace, asymmetric layouts in
  hero/spotlight sections; tight, efficient grids for shopping.
- **Honest.** Demo content labelled; no fake urgency ("only 2 left!" only if real stock ≤
  threshold); no fake countdowns.

## Colour tokens (Tailwind v4 `@theme` in `src/app/globals.css`)

| Token | Hex | Use |
|---|---|---|
| `--color-forest-900` | `#0B2A1E` | Footer bg, darkest text on cream |
| `--color-forest-800` | `#103727` | Primary hover, admin sidebar |
| `--color-forest-700` | `#174C37` | **Primary** — buttons, links, active nav |
| `--color-forest-500` | `#3F7A5F` | Secondary accents, chart series 1 |
| `--color-forest-100` | `#E3EEE7` | Success/subtle tint backgrounds |
| `--color-cream-50`  | `#FDFBF6` | Cards on cream |
| `--color-cream-100` | `#FAF7EF` | **Page background** |
| `--color-beige-200` | `#EFE8D9` | Section bands, input bg, skeletons |
| `--color-beige-300` | `#E2D8C3` | Borders |
| `--color-terracotta-600` | `#B85C2E` | Accent hover; accent text on cream (AA) |
| `--color-terracotta-500` | `#D97745` | **Accent** — badges, highlights, sale price, focus ring partner |
| `--color-terracotta-100` | `#F8E3D6` | Accent tint |
| `--color-ink-900` | `#252923` | Body text |
| `--color-ink-600` | `#5C6057` | Secondary text (AA on cream) |
| `--color-ink-500` | `#777A70` | Muted text — **large text / meta only** (check AA) |
| `--color-danger-600` | `#B42318` | Errors |
| `--color-warning-600` | `#B54708` | Low stock |
| `--color-info-600` | `#1F5E8C` | Info |

Rules:
- Terracotta `#D97745` on cream fails AA for body text — use `terracotta-600` for text,
  `500` for fills with white/ink text ≥ 18px bold or as decoration.
- Primary buttons: `forest-700` bg, `cream-50` text. Accent CTA (e.g. "Add to cart" on
  dark hero) may use terracotta-500 with ink-900 text.
- Max 1 accent element per viewport section. No gradients except a subtle photographic
  scrim on hero images.
- Admin uses the same tokens with a cooler, denser layout: white cards on `cream-100`,
  forest sidebar.

## Typography (`next/font/google`, `display: swap`)

- **Display:** `Young Serif` (400) — headings h1–h3, hero, section titles, price on PDP.
- **Body/UI:** `Mukta` (400/500/600/700; Latin + Devanagari — ready for Hindi copy).
- Numbers in tables/prices: Mukta with `font-variant-numeric: tabular-nums`.

Scale (mobile → desktop, `clamp`):
`display` 40→64 / 1.05; `h1` 32→48 / 1.1; `h2` 26→36 / 1.15; `h3` 20→24 / 1.25;
`body-lg` 18/1.6; `body` 16/1.6; `sm` 14/1.5; `xs` 12/1.4 (meta, badges — uppercase
tracking 0.06em sparingly).

## Spacing, radius, elevation

- 4px base. Section vertical rhythm: 64px mobile / 96px desktop. Container max 1280px,
  gutters 16 / 24 / 32.
- Radius: `sm 6px` inputs/badges, `md 10px` buttons/cards, `lg 16px` hero/media blocks,
  `full` for pills/avatars only. No 24px+ "blob" cards.
- Borders do most separation (`beige-300`, 1px). Shadows: `shadow-card: 0 1px 2px
  rgb(16 55 39 / 0.06), 0 4px 12px rgb(16 55 39 / 0.05)`; hover lift +1 step only.
- Motion: 150–200ms `ease-out` for hover/press, 250ms for drawers/sheets. Respect
  `prefers-reduced-motion`. No parallax, no scroll-jacking, no looping animations.

## Imagery

- Product images: 4:5 portrait in grids, square thumbnails in cart, `next/image` with
  `sizes`, blur placeholder from `beige-200`.
- Placeholders: tasteful, on-brand SVG illustrations/patterns in `public/images/placeholders/`
  (basket weave / sal-leaf motifs, flat beige+forest) labelled "Sample image". **Never**
  generic stock of people/farms that would misrepresent producers.
- Local motif: a subtle "tokri" (woven basket) line pattern used *once* per page max
  (hero edge, footer band). Build as inline SVG.

## Core components (build in `src/components/*`)

Shared: `Logo` (wordmark: "Tokrie" in Young Serif + small terracotta basket mark),
`Button` (primary/secondary/ghost/accent/destructive; sizes sm/md/lg; loading state),
`Price` (selling, strike MRP, % off), `Badge` (New, Bestseller, Limited stock, Demo,
Verified seller), `StatusBadge` (order/payment statuses, colour-mapped), `Rating`,
`QuantityStepper`, `EmptyState` (icon + title + text + action), `Skeleton*`,
`ErrorState`, `Pagination`, `Breadcrumbs`, `SectionHeader` (eyebrow + title + link),
`Field` (label + control + hint + error, wired to `aria-describedby`).

Store: `AnnouncementBar`, `SiteHeader`, `MobileBottomNav`, `SearchCommand` (typeahead
sheet), `ProductCard`, `ProductGrid`, `CategoryTile`, `SellerCard`, `LocalityChip`,
`FilterSidebar`/`FilterDrawer`, `SortSelect`, `ProductGallery` (zoom), `PincodeChecker`,
`OrderTimeline`, `CartLine`, `OrderSummary`, `AddressForm`, `Footer`,
`MadeInRamgarhBand`.

Admin: `AdminShell` (collapsible sidebar filtered by permissions), `DataTable` (server
pagination/sort/filter via URL params, bulk select), `StatCard`, `ChartCard`, `FormSection`,
`ImageUploader` (multi, drag-reorder, alt text required), `ConfirmDialog`,
`AuditTrail`.

## States checklist (every data view)

Loading skeleton (`loading.tsx` or Suspense) · empty state with a real next action ·
error boundary with retry · disabled/pending button states · optimistic UI only where
it's safely reversible (wishlist toggle, cart qty) · toast for async results
(`sonner` via shadcn).

## Accessibility

WCAG 2.2 AA. Visible focus ring: `2px forest-700 + 2px offset cream`. All icons-only
buttons have `aria-label`. Drawers/dialogs trap focus and restore it. Forms: labels always
visible (no placeholder-as-label), errors announced (`aria-live="polite"`). Touch targets
≥ 44px. Skip-to-content link.

## Anti-patterns (reject in review)

Purple/blue gradients · glassmorphism · emoji icons · centered-everything hero with
three feature cards · random rounded-3xl cards · lorem ipsum in shipped UI · fake
reviews/testimonials · dead buttons · infinite marquee logos · stock photos of
non-Ramgarh people.

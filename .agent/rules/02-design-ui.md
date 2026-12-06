---
trigger: glob
globs: src/app/**/*.tsx, src/components/**/*.tsx, src/app/globals.css
---

# UI / design rules

- Follow `docs/03-design-system.md` exactly: tokens, fonts (Young Serif display, Mukta body), radii, spacing, motion, component list.
- Look and feel: warm, editorial, premium Indian D2C. Cream page, forest primary, terracotta accent used sparingly.
- Mobile-first. Check 360px, 768px, 1280px widths for every screen you build.
- Icons: lucide-react only. Never emoji as icons.
- Reject: gradients, glassmorphism, centered hero + 3 feature cards, rounded-3xl blobs, lorem ipsum, fake urgency, fake reviews, infinite marquees.
- Accessibility: visible labels, focus rings, `aria-label` on icon buttons, focus trap in drawers/dialogs, 44px touch targets, `prefers-reduced-motion`.
- Every primary button does something real. If the backend is not built yet, do not render the button.
- Images: `next/image` with `sizes`; placeholders from `public/images/placeholders/` marked `Sample image`.

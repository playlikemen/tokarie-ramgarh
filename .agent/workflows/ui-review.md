---
description: Review built screens against the Tokrie design system and fix issues
---

1. Read `docs/03-design-system.md` and `.agent/rules/02-design-ui.md`.
2. Run `pnpm dev`. For each screen built in this phase, view it at 360px, 768px and 1280px.
3. Check each screen for:
   - token use only (no stray hex colours, no default shadcn grey/zinc look)
   - type scale and font families
   - spacing rhythm, alignment and container widths
   - hierarchy: one clear primary action per view
   - loading, empty and error states
   - focus rings, keyboard navigation, labels, contrast (AA)
   - anti-patterns listed in the design doc
4. List the issues found, worst first, with file paths.
5. Fix them. View the screens again to confirm the fixes.
6. Add a short note to `PROGRESS.md` under the current phase.

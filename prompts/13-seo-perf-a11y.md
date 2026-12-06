# Phase 13 — SEO, performance, accessibility

## Read
`docs/07-security-quality.md` (SEO, Performance, Accessibility), `docs/03-design-system.md#accessibility`. Next docs: metadata, `sitemap.ts`, `robots.ts`, `next/image`, `next/script`, bundle analysis.

## Tasks
1. `generateMetadata` on every public route (title template, description, canonical, OG/Twitter). Default OG image generated with `next/og` in brand style; product OG uses the primary image.
2. JSON-LD: Product (+ offers, availability, aggregateRating only when real), BreadcrumbList, Organization on home, LocalBusiness only for verified non-demo sellers. Validate with Google's Rich Results test format (schema.org shapes).
3. `sitemap.ts` (products, categories, sellers, localities, content pages; `lastModified` from `updated_at`; exclude demo in production) and `robots.ts` (disallow per routes doc). Demo products `noindex` in production.
4. Security headers + CSP in `next.config.ts` (Razorpay, blob host). `images.remotePatterns` for the blob host.
5. Performance: measure Lighthouse mobile on home, `/shop`, a PDP, `/cart`. Fix LCP (hero `priority`, right `sizes`), CLS (reserved image boxes, font fallback metrics), INP (smaller client islands). Ensure recharts/admin code is not in storefront chunks. Record before/after scores in `PROGRESS.md`.
6. Accessibility: keyboard-only pass through browse → cart → checkout → account; screen-reader labels; focus management in drawers/dialogs; `@axe-core/playwright` checks added to e2e for the pages listed in the doc with zero serious violations.

## Done when
Lighthouse mobile ≥ 90 performance, 100 accessibility, 100 SEO, ≥ 95 best practices on home, listing and PDP (local production build). axe clean. `/verify` passes.

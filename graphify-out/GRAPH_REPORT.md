# Graph Report - tokarie-ramgarh  (2026-12-28)

## Corpus Check
- 439 files · ~257,686 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 58 file(s) not represented in the graph (top: (none) 54, .example 1, .ico 1)

## Summary
- 2778 nodes · 10527 edges · 136 communities (120 shown, 16 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 262 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `587b6040`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- react
- csv.ts
- client.ts
- site-header-client.tsx
- seed/index.ts
- guards.ts
- requireStaffPage
- EmptyState
- Button
- drizzle-orm
- services/admin-orders.ts
- services/admin-content.ts
- zod
- package.json
- content-page-view.tsx
- dashboard-charts.tsx
- actions/cart.ts
- services/admin-sellers.ts
- validators/admin-orders.ts
- placeOrder
- Notes
- cn
- actions/account.ts
- relations.ts
- BannersManager
- Phase 05 — Catalog, filters and search
- localities-manager.tsx
- audit
- env
- product-gallery.tsx
- env
- services/admin-localities.ts
- requireStaff
- locale-provider.tsx
- categories/[slug]/page.tsx
- enforceRateLimit
- (store)/page.tsx
- requireUserPage
- Post-Phase-15 Storefront, Cart & PIN Fixes (2026-12-14)
- can
- validators/admin-catalog.ts
- devDependencies
- log.ts
- validators/admin-inventory.ts
- services/checkout.ts
- components.json
- cf-strip-cache-components.mjs
- CheckoutClient
- roles.ts
- wishlist-button.tsx
- Ramgarh की Tokrie — Original Product Brief (source of truth)
- validators/settings.ts
- db
- scripts
- ProductForm
- compilerOptions
- README.md
- Skeleton
- admin/coupons.ts
- Logo
- qa-enhancements.test.ts
- order-timeline.tsx
- better-auth
- app/layout.tsx
- e2e-db.ts
- Ramgarh की Tokrie — Store Owner & Admin Handbook
- phase12-admin-ops.test.ts
- storage/index.ts
- 02 — Database Schema (Drizzle / PostgreSQL)
- inbox.ts
- 03 — Design System
- login/page.tsx
- services/settings.ts
- account/orders/[id]/invoice/page.tsx
- PincodeChecker
- pitch/page.tsx
- 04 — Routes & Pages
- Ramgarh की Tokrie — Agent Guide
- 01 — Architecture
- cart-store.ts
- 09 — Local Setup & Deployment
- Build Ramgarh की Tokrie end to end
- deploy-cloudflare.sh
- getCartView
- 06 — Admin Panel, RBAC & Audit
- 08 — Seed Data & Demo-Content Policy
- eslint.config.mjs
- allowBuilds
- Tasks
- Phase 03 — Seed data and admin bootstrap
- actions/checkout.ts
- config.ts
- Phase 10 — Admin products, categories, inventory
- Phase 11 — Admin orders, customers, coupons, reviews
- Phase 12 — Sellers, submissions, localities, content, settings, staff, roles, audit
- Phase 13 — SEO, performance, accessibility
- Phase 14 — Test suite completion and security review
- Phase 15 — Documentation and launch prep
- Phase 09 — Admin shell and dashboard
- analytics.ts
- repository
- host-stop.sh
- 00-project-context.md
- 02-design-ui.md
- 04-data-honesty.md
- postcss.config.mjs
- prompts/README.md
- host-start.sh
- vercel.json
- { signIn, signUp, signOut, useSession }
- checkout/page.tsx
- messaging.ts
- recently-viewed.tsx
- requireUser
- rate-limit.ts
- admin-settings.ts
- admin-shell.tsx
- register/page.tsx
- input-group.tsx
- footer.tsx
- account/orders/[id]/page.tsx
- export/route.ts
- razorpay.ts
- services/admin-reviews.ts
- dotenv
- (store)/layout.tsx
- ImageUploader
- Phase 08 — Auth pages, customer account, order tracking, notifications
- AdminRoleDetail
- Phase 04 — Storefront chrome and homepage

## God Nodes (most connected - your core abstractions)
1. `next` - 179 edges
2. `cn()` - 172 edges
3. `Button()` - 167 edges
4. `assertCan()` - 162 edges
5. `react` - 134 edges
6. `lucide-react` - 108 edges
7. `Badge()` - 99 edges
8. `requireStaff()` - 99 edges
9. `Input()` - 88 edges
10. `drizzle-orm` - 85 edges

## Surprising Connections (you probably didn't know these)
- `Admin — `src/app/admin` (layout calls `requireStaff()`; each page calls `assertCan(...)`)` --references--> `requireStaff()`  [INFERRED]
  docs/04-routes.md → src/server/auth/guards.ts
- `Tasks` --references--> `seedOrders()`  [INFERRED]
  prompts/03-seed.md → src/server/db/seed/orders.ts
- `Seed script — `src/server/db/seed/index.ts` (`pnpm db:seed`)` --references--> `placeOrder()`  [INFERRED]
  docs/08-seed-data.md → src/server/services/checkout.ts
- `Cart` --references--> `quote()`  [INFERRED]
  docs/05-commerce-flows.md → src/server/services/pricing.ts
- `Core components (build in `src/components/*`)` --references--> `OrderTimeline()`  [INFERRED]
  docs/03-design-system.md → src/components/account/order-timeline.tsx

## Import Cycles
- None detected.

## Communities (136 total, 16 thin omitted)

### Community 0 - "react"
Cohesion: 0.08
Nodes (50): lucide-react, react, sonner, LABELS, LinkedAccountsCardProps, ProfileFormsProps, ChartCardProps, CustomerDetailClient() (+42 more)

### Community 1 - "csv.ts"
Cohesion: 0.67
Nodes (3): RFC-4180, toCsvRow(), toSafeCsvCell()

### Community 2 - "client.ts"
Cohesion: 0.08
Nodes (24): NotificationsListProps, Database, DrizzleDb, errorMessage(), globalForDb, GlobalWithDb, isReadOnlyQuery(), isSubrequestLimitError() (+16 more)

### Community 3 - "site-header-client.tsx"
Cohesion: 0.11
Nodes (22): ActiveNavLinkInner(), NavLink(), SiteHeaderClient(), SiteHeaderClientProps, DropdownMenu(), DropdownMenuCheckboxItem(), DropdownMenuContent(), DropdownMenuItem() (+14 more)

### Community 4 - "seed/index.ts"
Cohesion: 0.12
Nodes (22): productImages, CATEGORY_TREE, CategorySeed, seedCategories(), main(), runSeed(), RunSeedOptions, seedLocalities() (+14 more)

### Community 5 - "guards.ts"
Cohesion: 0.09
Nodes (42): main(), promptForMissing(), readArg(), auth, AuthInstance, AuthSession, StaffContext, VALID_PERMISSIONS (+34 more)

### Community 6 - "requireStaffPage"
Cohesion: 0.07
Nodes (56): AdminAuditLogsPage(), AuditLogsContent(), metadata, readParam(), SearchParamsInput, AdminContentPage(), ContentAdminInner(), metadata (+48 more)

### Community 7 - "EmptyState"
Cohesion: 0.07
Nodes (58): AddressManager(), OrderActionsProps, RazorpayCheckoutInstance, RazorpaySuccessResponse, RazorpayWindow, CategoryFormDraft, ConfirmDialog(), ConfirmDialogProps (+50 more)

### Community 8 - "Button"
Cohesion: 0.05
Nodes (57): Admin UX standards, buildOrdersHref(), formatPlacedDate(), metadata, normalizeFilter(), normalizePage(), ORDER_TABS, OrdersListContent() (+49 more)

### Community 9 - "drizzle-orm"
Cohesion: 0.12
Nodes (31): drizzle-orm, hasFlag(), runPurgeDemo(), ExternalBuyLink, ProductSpecification, slugRedirects, localityTypeEnum, deliveryZones (+23 more)

### Community 10 - "services/admin-orders.ts"
Cohesion: 0.12
Nodes (16): SerializedOrderDetail, DUPLICATE_CAPTURE_CODE, AdminOrderListRow, callRazorpayRefundApi(), CSV_HEADERS, isRefundEligibleOrder(), PendingRefund, REFUND_ONLY_STATUSES (+8 more)

### Community 11 - "services/admin-content.ts"
Cohesion: 0.08
Nodes (49): handleDeleteCollection(), handleDeleteTestimonial(), handleSaveAnnouncement(), handleSaveCollection(), handleSaveHomepage(), handleSavePage(), handleSaveTestimonial(), deleteBannerAction (+41 more)

### Community 12 - "zod"
Cohesion: 0.13
Nodes (18): zod, GET(), QuerySchema, ActionError, ActionResult, err(), ok(), action() (+10 more)

### Community 13 - "package.json"
Cohesion: 0.05
Nodes (42): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, cmdk@^1.1.1, cn@^0.5.2, drizzle-orm@^0.45.4, lucide-react@^1.88.0, @neondatabase/serverless@^1.2.2 (+34 more)

### Community 14 - "content-page-view.tsx"
Cohesion: 0.14
Nodes (21): CONTENT_SECURITY_POLICY, nextConfig, next, AboutPage(), generateMetadata(), ContactPage(), generateMetadata(), FaqPage() (+13 more)

### Community 15 - "dashboard-charts.tsx"
Cohesion: 0.08
Nodes (53): recharts@^3.11.3, Tasks, recharts, AdminDashboardPage(), DashboardContent(), formatIstDateInput(), formatShortIstTimestamp(), metadata (+45 more)

### Community 16 - "actions/cart.ts"
Cohesion: 0.15
Nodes (15): handleQuantityChange(), handleRemoveCoupon(), removeCouponAction, updateCartItemAction, CartIdentity, setGuestCartCookie(), AddToCartInput, addToCartSchema (+7 more)

### Community 17 - "services/admin-sellers.ts"
Cohesion: 0.08
Nodes (29): handleQuickVerify(), handleRejectVerification(), handleSave(), handleToggleStatus(), handleConfirm(), createSellerAction, toggleSellerStatusAction, updateSellerAction (+21 more)

### Community 18 - "validators/admin-orders.ts"
Cohesion: 0.13
Nodes (13): bulkMarkPackedSchema, NOTE_REQUIRED_STATUSES, optionalDateString, optionalNullableDate, optionalNullableUrl, ORDER_PAYMENT_STATUS_VALUES, ORDER_SORT_VALUES, ORDER_STATUS_VALUES (+5 more)

### Community 19 - "placeOrder"
Cohesion: 0.13
Nodes (18): Commerce & security rules, Checkout (requires login), 07 — Security, SEO, Performance, Accessibility, Testing, Accessibility, Performance budgets, Security checklist (each item must be true before launch), SEO, Testing strategy (+10 more)

### Community 20 - "Notes"
Cohesion: 0.13
Nodes (30): Core components (build in `src/components/*`), Notes, Tasks, Pagination(), ActiveFilterChips(), FilterControlsProps, FilterDrawer(), FilterFormBody() (+22 more)

### Community 21 - "cn"
Cohesion: 0.07
Nodes (56): radix-ui, StyleguideInteractive(), CategoriesManager(), handleReorder(), handleToggle(), openCreate(), openEdit(), renderCategoryRow() (+48 more)

### Community 22 - "actions/account.ts"
Cohesion: 0.07
Nodes (39): handleConfirmDelete(), handleSetDefault(), formatNotificationTime(), NotificationsList(), handleMarkAllRead(), handleMarkRead(), ProfileForms(), handlePasswordSubmit() (+31 more)

### Community 23 - "relations.ts"
Cohesion: 0.05
Nodes (76): products, tsvector, coupons, reviews, wishlistItems, wishlists, actorTypeEnum, couponScopeEnum (+68 more)

### Community 24 - "BannersManager"
Cohesion: 0.13
Nodes (21): BannersManager(), handleDelete(), handleReorder(), handleSave(), handleSaveSettings(), handleToggleActive(), openDuplicate(), openEdit() (+13 more)

### Community 25 - "Phase 05 — Catalog, filters and search"
Cohesion: 0.50
Nodes (3): Done when, Phase 05 — Catalog, filters and search, Read

### Community 26 - "localities-manager.tsx"
Cohesion: 0.08
Nodes (39): Tasks, CouponDraft, CouponsManager(), handleSave(), openCreate(), openEdit(), CouponsManagerProps, draftFromCoupon() (+31 more)

### Community 27 - "audit"
Cohesion: 0.14
Nodes (38): slugify(), createCategory(), createProduct(), deleteCategory(), deleteProduct(), normalizeVariantsForSave(), updateCategory(), updateProduct() (+30 more)

### Community 28 - "env"
Cohesion: 0.06
Nodes (35): concurrency, cancel-in-progress, group, env, name, runs-on, steps, timeout-minutes (+27 more)

### Community 29 - "product-gallery.tsx"
Cohesion: 0.18
Nodes (7): Done when, Phase 06 — Product page, sellers, local discovery, wishlist, content pages, Read, Tasks, ProductGallery(), ProductGalleryProps, PdpImage

### Community 30 - "env"
Cohesion: 0.06
Nodes (34): BETTER_AUTH_SECRET, BETTER_AUTH_URL, CRON_SECRET, DATABASE_URL, NEXT_PUBLIC_APP_URL, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER (+26 more)

### Community 31 - "services/admin-localities.ts"
Cohesion: 0.10
Nodes (29): handleCsvImport(), handleDeleteLocality(), handleDeleteZone(), handleSaveLocality(), bulkImportZonesAction, createLocalityAction, deleteDeliveryZoneAction, deleteLocalityAction (+21 more)

### Community 32 - "requireStaff"
Cohesion: 0.13
Nodes (24): 2. Authorization & Data Scoping, handleGenerateResetLink(), handleStatusToggle(), handleAdjustSubmit(), handleNotesSubmit(), handleShippingSubmit(), generateCustomerResetLinkAction, setCustomerStatusAction (+16 more)

### Community 33 - "locale-provider.tsx"
Cohesion: 0.29
Nodes (11): LocaleContext, LocaleContextValue, LocaleProvider(), readClientLocale(), subscribeLocale(), LOCALE_COOKIE, LOCALE_STORAGE_KEY, parseLocale() (+3 more)

### Community 34 - "categories/[slug]/page.tsx"
Cohesion: 0.13
Nodes (26): Acceptance criteria (from brief §19), AdminBannersPage(), BannersContent(), metadata, CategoryContent(), CategorySlugPage(), generateMetadata(), generateStaticParams() (+18 more)

### Community 35 - "enforceRateLimit"
Cohesion: 0.14
Nodes (24): GET(), handleSaveAddress(), resetForm(), handleSubmit(), handleSubmit(), cancelCustomerOrderAction, requestReturnOrderAction, saveAddressAction (+16 more)

### Community 36 - "(store)/page.tsx"
Cohesion: 0.05
Nodes (67): Mobile E2E Overflow Fix, Storefront Polish & Cloudflare ISR Pipeline, Mobile Native App UX & Admin-Managed Banner/Flyer Carousels, generateMetadata(), generateStaticParams(), instant, LocalityDetailPage(), EMPTY_BANNERS, EMPTY_SHELVES (+59 more)

### Community 37 - "requireUserPage"
Cohesion: 0.13
Nodes (19): AddressesContent(), AddressesPage(), metadata, ACCOUNT_LINKS, AccountGuarded(), AccountLayout(), metadata, NotificationsContent() (+11 more)

### Community 38 - "Post-Phase-15 Storefront, Cart & PIN Fixes (2026-12-14)"
Cohesion: 0.26
Nodes (11): Post-Phase-15 Storefront, Cart & PIN Fixes (2026-12-14), AddToCartButton(), handleAdd(), AddToCartButtonProps, setCartCount(), PdpCartActions(), handleAddToCart(), PdpCartActionsProps (+3 more)

### Community 39 - "can"
Cohesion: 0.06
Nodes (54): AdminCouponsContent(), AdminCouponsPage(), metadata, AdminCustomerDetailContent(), AdminCustomerDetailPage(), metadata, AdminCustomersContent(), AdminCustomersPage() (+46 more)

### Community 40 - "validators/admin-catalog.ts"
Cohesion: 0.06
Nodes (49): handleSave(), runBulkAction(), createCategoryAction, deleteCategoryAction, invalidateCategoryTags(), reorderCategoryAction, toggleCategoryActiveAction, updateCategoryAction (+41 more)

### Community 41 - "devDependencies"
Cohesion: 0.08
Nodes (31): bugs, url, description, devDependencies, @axe-core/playwright@^4.14.1, @playwright/test@^1.65.2, tailwindcss@4.3.3, @tailwindcss/postcss@4.3.3 (+23 more)

### Community 42 - "log.ts"
Cohesion: 0.31
Nodes (9): isSensitiveKey(), LogLevel, redactInternal(), redactValue(), sanitizeError(), scrubErrorMessage(), SENSITIVE_SUBSTRINGS, SENSITIVE_TOKENS (+1 more)

### Community 43 - "validators/admin-inventory.ts"
Cohesion: 0.12
Nodes (16): openHistory(), InventoryManagerProps, getVariantMovementsAction, AdminInventoryRow, AdjustInventoryInput, adjustInventorySchema, ADJUSTMENT_REASONS, AdjustmentReason (+8 more)

### Community 44 - "services/checkout.ts"
Cohesion: 0.06
Nodes (52): Code standards, server-only, GET(), isAuthorizedCron(), POST(), CartViewClientProps, OrderSummaryProps, ErrorCode (+44 more)

### Community 45 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 46 - "cf-strip-cache-components.mjs"
Cohesion: 0.15
Nodes (14): CACHE_LIFE_SECONDS, changed, configPath, getCallName(), getDirectiveString(), getFunctionLabel(), helperPath, nextConfig (+6 more)

### Community 47 - "CheckoutClient"
Cohesion: 0.15
Nodes (21): OrderActions(), handleCancelSubmit(), handleRetryPayment(), handleReturnSubmit(), handleSwitchToCod(), CheckoutClient(), handlePlaceOrder(), handleRetryPayment() (+13 more)

### Community 48 - "roles.ts"
Cohesion: 0.09
Nodes (30): handleSave(), saveUpdate(), handlePromote(), submitModeration(), moderateReviewAction, createRoleAction, updateRoleAction, promoteStaffAction (+22 more)

### Community 49 - "wishlist-button.tsx"
Cohesion: 0.16
Nodes (18): WishlistButton(), handleToggle(), WishlistButtonProps, WishlistHydratorClient(), WishlistHydratorClientProps, WishlistHydrator(), currentState, emit() (+10 more)

### Community 50 - "Ramgarh की Tokrie — Original Product Brief (source of truth)"
Cohesion: 0.10
Nodes (21): 10. Local identity, 11. Backend, 12. Code quality, 13. Notifications, 14. SEO, performance, a11y, 15. Security and reliability, 16. Seed data, 17. Routes (+13 more)

### Community 51 - "validators/settings.ts"
Cohesion: 0.16
Nodes (14): ContentManagerProps, AnnouncementBarProps, isSafeHref(), ReplaceLaunchWarning, lenientSafeHrefSchema, safeHrefSchema, announcementMessageSchema, AnnouncementSettingsValue (+6 more)

### Community 52 - "db"
Cohesion: 0.11
Nodes (18): container_name, environment, healthcheck, image, ports, restart, volumes, POSTGRES_DB (+10 more)

### Community 53 - "scripts"
Cohesion: 0.11
Nodes (19): scripts, admin:create, build, cf:deploy, cf:tail, db:generate, db:migrate, db:seed (+11 more)

### Community 54 - "ProductForm"
Cohesion: 0.16
Nodes (20): createInitialState(), optionalIntInput(), paiseToInputRupees(), ProductForm(), addExternalLink(), addSpec(), addVariant(), handleNameChange() (+12 more)

### Community 55 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 56 - "README.md"
Cohesion: 0.12
Nodes (13): 10 — Roadmap (build order for Antigravity), Remaining Launch Hardening Items, Security Review — Ramgarh की Tokrie, Summary Verdict, Available Scripts, Creating Your First Admin Account, Documentation, Environment Variables & Honest Degradation (+5 more)

### Community 57 - "Skeleton"
Cohesion: 0.10
Nodes (30): AdminCategoriesPage(), CategoriesContent(), metadata, AdminInventoryPage(), InventoryContent(), metadata, AdminEditProductPage(), EditProductContent() (+22 more)

### Community 58 - "admin/coupons.ts"
Cohesion: 0.12
Nodes (21): handleToggleActive(), createCouponAction, deleteCouponAction, toggleCouponActiveAction, updateCouponAction, createAdminCoupon(), deleteAdminCoupon(), normalizeScopeIds() (+13 more)

### Community 59 - "Logo"
Cohesion: 0.18
Nodes (11): Don't, Done when, Phase 02 — Design system, shared components, layouts, Read, Tasks, AuthLayout(), NotFound(), Logo() (+3 more)

### Community 60 - "qa-enhancements.test.ts"
Cohesion: 0.21
Nodes (10): KNOWN_RAMGARH_AREAS, RAMGARH_BLOCKS, RamgarhPincodeInfo, SAMPLE_SERVICEABLE_PINCODES, reconcilePaymentSchema, SETTLEMENT_STATUS_VALUES, CERTIFICATION_TYPE_VALUES, SELLER_CATEGORY_VALUES (+2 more)

### Community 61 - "order-timeline.tsx"
Cohesion: 0.13
Nodes (15): 05 — Commerce Flows (cart → checkout → payment → fulfilment), Cart, Inventory admin, Order status machine — `src/server/services/order-status.ts`, Order tracking UI, Pricing engine — `src/server/services/pricing.ts`, Search — `src/server/services/search.ts`, ACTOR_LABELS (+7 more)

### Community 62 - "better-auth"
Cohesion: 0.13
Nodes (12): better-auth@^1.7.29, Do, Don't, Done when, Phase 00 — Kickoff (no feature code), Read, better-auth, GET (+4 more)

### Community 63 - "app/layout.tsx"
Cohesion: 0.16
Nodes (10): jetbrainsMono, metadata, notoDevanagari, plusJakarta, RootLayout(), viewport, youngSerif, Toaster() (+2 more)

### Community 64 - "e2e-db.ts"
Cohesion: 0.28
Nodes (10): postgres@^4.2.0, @playwright/test, postgres, archiveE2eProductBySlug(), cleanupE2eDeliveryZone(), createE2eSql(), ensureE2eAdminAccount(), ensureE2eDeliveryZone() (+2 more)

### Community 65 - "Ramgarh की Tokrie — Store Owner & Admin Handbook"
Cohesion: 0.15
Nodes (12): 1. Logging In & Setting Up Staff Accounts, 2. Launching Without Demo Data (Before Opening to Real Customers), 3. Adding Real Ramgarh Sellers & Localities, 4. Managing Products, Variants & Stock, 5. Processing & Fulfilling Orders (`/admin/orders`), 6. Coupons, Reviews & Daily Checks, 7. Quick Pre-Launch Checklist, Creating a Product (`/admin/products/new`) (+4 more)

### Community 66 - "phase12-admin-ops.test.ts"
Cohesion: 0.16
Nodes (19): vitest, loadStaffContextForUser(), SessionUser, db, adminAuditLogs, categories, productVariants, sellers (+11 more)

### Community 67 - "storage/index.ts"
Cohesion: 0.21
Nodes (7): hasLocalChromium, POST(), toHttpStatus, AllowedImageExt, detectImageType(), StoredUploadResult, storeUploadedImage()

### Community 68 - "02 — Database Schema (Drizzle / PostgreSQL)"
Cohesion: 0.18
Nodes (10): 02 — Database Schema (Drizzle / PostgreSQL), Catalog, Content & settings, Critical transactions (implement in services, test them), Engagement, Enums, Geography, Identity & access (+2 more)

### Community 69 - "inbox.ts"
Cohesion: 0.23
Nodes (11): markAllInquiriesReadAction, markInquiryReadAction, toggleSubscriberStatusAction, markAdminInquiryRead(), markAllAdminInquiriesRead(), toggleNewsletterSubscriberStatus(), markAllInquiriesReadSchema, MarkInquiryReadInput (+3 more)

### Community 70 - "03 — Design System"
Cohesion: 0.20
Nodes (9): 03 — Design System, Accessibility, Anti-patterns (reject in review), Colour tokens (Tailwind v4 `@theme` in `src/app/globals.css`), Imagery, Personality, Spacing, radius, elevation, States checklist (every data view) (+1 more)

### Community 71 - "login/page.tsx"
Cohesion: 0.33
Nodes (8): LoginContent(), LoginPage(), metadata, LoginForm(), handleDemoSignIn(), handleSubmit(), signInWithCredentials(), mapSignInError()

### Community 72 - "services/settings.ts"
Cohesion: 0.29
Nodes (10): BannersManagerProps, storeSettings, getAnnouncementSettings(), getDeliverySettings(), getHomepageSettings(), getSocialSettings(), readAllSettingRows(), readSettingRow() (+2 more)

### Community 73 - "account/orders/[id]/invoice/page.tsx"
Cohesion: 0.33
Nodes (8): formatInvoiceDate(), InvoiceContent(), InvoicePage(), metadata, InvoicePrintButton(), getCustomerOrderDetail(), maskGatewayReference(), getStoreSettings()

### Community 74 - "PincodeChecker"
Cohesion: 0.60
Nodes (5): runCheck(), PincodeChecker(), checkPin(), handleSubmit(), checkPincodeAction

### Community 75 - "pitch/page.tsx"
Cohesion: 0.22
Nodes (9): FLOW_STEPS, MANAGED_SERVICES, metadata, PitchPage(), PRICING_TIERS, PROBLEM_SOLUTIONS, ROADMAP, STAKEHOLDERS (+1 more)

### Community 76 - "04 — Routes & Pages"
Cohesion: 0.25
Nodes (7): 04 — Routes & Pages, Account — `src/app/account` (layout requires session; side nav desktop, list mobile), Admin — `src/app/admin` (layout calls `requireStaff()`; each page calls `assertCan(...)`), API route handlers — `src/app/api`, Auth — `src/app/(auth)`, Root files, Storefront — `src/app/(store)` (layout: AnnouncementBar, SiteHeader, Footer, MobileBottomNav)

### Community 77 - "Ramgarh की Tokrie — Agent Guide"
Cohesion: 0.25
Nodes (7): Commands, Hard rules, Next.js upgrade reminders, Ramgarh की Tokrie — Agent Guide, Read first (every session), Stack (fixed — do not swap), This is NOT the Next.js you know

### Community 78 - "01 — Architecture"
Cohesion: 0.29
Nodes (6): 01 — Architecture, Directory layout, Feature flags from env, Layering rules, Seller-dashboard readiness, Stack (decided — do not swap)

### Community 79 - "cart-store.ts"
Cohesion: 0.20
Nodes (13): CartHydrator(), CartHydratorClient(), CartStoreSnapshot, emit(), getServerSnapshot(), getSnapshot(), hydrateCartCount(), listeners (+5 more)

### Community 80 - "09 — Local Setup & Deployment"
Cohesion: 0.29
Nodes (6): 09 — Local Setup & Deployment, Launch checklist (client-facing; mirror in README), Live deployment: Cloudflare Workers + Neon (current), Local development, Production (Vercel + Neon + Vercel Blob), Workers-specific behaviour

### Community 81 - "Build Ramgarh की Tokrie end to end"
Cohesion: 0.29
Nodes (6): 1. Read before you write any code, 2. How to work, 3. Host machine notes (this server), 4. Non-negotiables, 5. Finish line, Build Ramgarh की Tokrie end to end

### Community 82 - "deploy-cloudflare.sh"
Cohesion: 0.29
Nodes (5): BETTER_AUTH_URL, NEXT_PUBLIC_APP_NAME, NEXT_PUBLIC_APP_URL, NODE_ENV, deploy-cloudflare.sh script

### Community 83 - "getCartView"
Cohesion: 0.19
Nodes (14): handleApplyCoupon(), handleRemove(), applyCouponAction, removeCartItemAction, addToCartItem(), applyCartCoupon(), ensureCartRow(), findCartRow() (+6 more)

### Community 84 - "06 — Admin Panel, RBAC & Audit"
Cohesion: 0.33
Nodes (5): 06 — Admin Panel, RBAC & Audit, Audit log — `src/server/services/audit.ts`, Guards — `src/server/auth/guards.ts`, `src/server/rbac/can.ts`, Order detail page (`/admin/orders/[id]`), Permission catalogue — `src/server/rbac/permissions.ts` (source of truth)

### Community 85 - "08 — Seed Data & Demo-Content Policy"
Cohesion: 0.33
Nodes (5): 08 — Seed Data & Demo-Content Policy, Non-negotiable honesty rules, Replacing demo content (for the client — copy into README), `scripts/create-admin.ts` (`pnpm admin:create --email x --role super_admin`), Seed script — `src/server/db/seed/index.ts` (`pnpm db:seed`)

### Community 86 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^10, eslint-config-next@16.5.0, eslint, eslint-config-next

### Community 87 - "allowBuilds"
Cohesion: 0.33
Nodes (5): allowBuilds, esbuild, sharp, unrs-resolver, workerd

### Community 88 - "Tasks"
Cohesion: 0.40
Nodes (4): Don't, Done when, Phase 01 — Foundation: env, database, auth, RBAC, Read

### Community 89 - "Phase 03 — Seed data and admin bootstrap"
Cohesion: 0.33
Nodes (5): Don't, Done when, Phase 03 — Seed data and admin bootstrap, Read, Tasks

### Community 90 - "actions/checkout.ts"
Cohesion: 0.14
Nodes (18): CheckoutSuccessPage(), metadata, SuccessContent(), CheckoutSuccessClient(), failPaymentSchema, pollCheckoutSuccessAction, pollSuccessSchema, quoteCheckoutSchema (+10 more)

### Community 91 - "config.ts"
Cohesion: 0.19
Nodes (9): ForgotPasswordContent(), ForgotPasswordPage(), metadata, features, EmailProvider, EmailSendResult, escapeHtml(), ResendEmailProvider (+1 more)

### Community 92 - "Phase 10 — Admin products, categories, inventory"
Cohesion: 0.40
Nodes (4): Done when, Phase 10 — Admin products, categories, inventory, Read, Tasks

### Community 93 - "Phase 11 — Admin orders, customers, coupons, reviews"
Cohesion: 0.40
Nodes (4): Done when, Phase 11 — Admin orders, customers, coupons, reviews, Read, Tasks

### Community 94 - "Phase 12 — Sellers, submissions, localities, content, settings, staff, roles, audit"
Cohesion: 0.40
Nodes (4): Done when, Phase 12 — Sellers, submissions, localities, content, settings, staff, roles, audit, Read, Tasks

### Community 95 - "Phase 13 — SEO, performance, accessibility"
Cohesion: 0.40
Nodes (4): Done when, Phase 13 — SEO, performance, accessibility, Read, Tasks

### Community 96 - "Phase 14 — Test suite completion and security review"
Cohesion: 0.40
Nodes (4): Done when, Phase 14 — Test suite completion and security review, Read, Tasks

### Community 97 - "Phase 15 — Documentation and launch prep"
Cohesion: 0.40
Nodes (4): Done when, Phase 15 — Documentation and launch prep, Read, Tasks

### Community 98 - "Phase 09 — Admin shell and dashboard"
Cohesion: 0.50
Nodes (3): Done when, Phase 09 — Admin shell and dashboard, Read

### Community 99 - "analytics.ts"
Cohesion: 0.20
Nodes (13): sellerSubmissions, maskEmail(), calcDeltaPercent(), DashboardAnalyticsInput, DashboardAnalyticsResult, getDashboardAnalytics(), getIstDayStartUtc(), LowStockDashboardItem (+5 more)

### Community 100 - "repository"
Cohesion: 0.67
Nodes (3): repository, type, url

### Community 115 - "checkout/page.tsx"
Cohesion: 0.26
Nodes (12): CartPage(), CartPageContent(), metadata, CheckoutContent(), CheckoutPage(), metadata, parseBuyNowParam(), resolveCartIdentity() (+4 more)

### Community 116 - "messaging.ts"
Cohesion: 0.22
Nodes (6): Known Limitations, defaultSmsProvider, defaultWhatsappProvider, MessagingProvider, MessagingSendResult, NoopMessagingProvider

### Community 117 - "recently-viewed.tsx"
Cohesion: 0.31
Nodes (8): EMPTY_LIST, getServerSnapshot(), listeners, readFromStorage(), RecentlyViewed(), RecentlyViewedProps, RecentlyViewedSnapshot, subscribe()

### Community 119 - "requireUser"
Cohesion: 0.20
Nodes (11): handleSubmit(), submitReviewAction, listWishlistAction, toggleWishlistAction, requireUser(), submitProductReview(), listWishlistProducts(), CreateReviewInput (+3 more)

### Community 120 - "rate-limit.ts"
Cohesion: 0.36
Nodes (7): checkMemoryRateLimit(), checkRateLimit(), checkUpstashRateLimit(), MemoryBucket, memoryStore, RateLimitOptions, RateLimitResult

### Community 121 - "admin-settings.ts"
Cohesion: 0.27
Nodes (12): handleSaveSocial(), handleSaveStore(), updateDeliverySettingsAction, updateSocialSettingsAction, updateStoreSettingsAction, readSettingDirect(), updateDeliverySettings(), updateSocialSettings() (+4 more)

### Community 122 - "admin-shell.tsx"
Cohesion: 0.10
Nodes (19): Final Summary, Final Verification Snapshot (2026-12-07), Phases, Post-Phase-15 Deployment, Branding & Media Updates, PROGRESS — Ramgarh की Tokrie, AdminGuarded(), AdminLayout(), ADMIN_NAV_GROUPS (+11 more)

### Community 123 - "register/page.tsx"
Cohesion: 0.25
Nodes (10): 3. Input Validation & Output Encoding, 5. Platform & Transport, Checklist Verification, metadata, RegisterContent(), RegisterPage(), mapSignUpError(), RegisterForm() (+2 more)

### Community 124 - "input-group.tsx"
Cohesion: 0.28
Nodes (8): class-variance-authority, InputGroupAddon(), inputGroupAddonVariants, InputGroupButton(), inputGroupButtonVariants, InputGroupInput(), InputGroupText(), InputGroupTextarea()

### Community 125 - "footer.tsx"
Cohesion: 0.20
Nodes (15): SettingsManagerProps, CategoryTileProps, FooterDirectory(), FooterDirectoryProps, FooterProps, getFooterYear(), LanguageToggle(), useTokrieLocale() (+7 more)

### Community 126 - "account/orders/[id]/page.tsx"
Cohesion: 0.36
Nodes (7): formatDateOnly(), formatDateTime(), isSafeHttpUrl(), metadata, OrderDetailContent(), OrderDetailPage(), CopyTrackingButton()

### Community 127 - "export/route.ts"
Cohesion: 0.38
Nodes (6): GET(), httpStatusForErrorCode(), normalizeDetails(), toActionError(), zodErrorToActionError(), adminOrderListQuerySchema

### Community 128 - "razorpay.ts"
Cohesion: 0.14
Nodes (21): Don't, Done when, Phase 07 — Cart, coupons, checkout, COD, Razorpay, Read, Tasks, POST(), RazorpayWebhookPayload, CAPTURED_AFTER_CANCEL_CODE (+13 more)

### Community 129 - "services/admin-reviews.ts"
Cohesion: 0.43
Nodes (5): AdminReviewRow, AdminReviewListQuery, adminReviewListQuerySchema, ModerateReviewInput, moderateReviewSchema

### Community 130 - "dotenv"
Cohesion: 0.33
Nodes (4): dotenv@^18.0.10, drizzle-kit@^0.31.11, dotenv, drizzle-kit

### Community 131 - "(store)/layout.tsx"
Cohesion: 0.23
Nodes (12): Tasks, AnnouncementSlot(), StoreLayout(), AnnouncementBar(), Footer(), MOBILE_ITEMS, MobileBottomNav(), HeaderWithSession() (+4 more)

### Community 133 - "Phase 08 — Auth pages, customer account, order tracking, notifications"
Cohesion: 0.40
Nodes (4): Done when, Phase 08 — Auth pages, customer account, order tracking, notifications, Read, Tasks

### Community 134 - "AdminRoleDetail"
Cohesion: 0.40
Nodes (5): RolesManagerProps, UsersManagerProps, AdminRoleDetail, AdminRoleOption, AdminStaffMemberRow

### Community 135 - "Phase 04 — Storefront chrome and homepage"
Cohesion: 0.50
Nodes (3): Done when, Phase 04 — Storefront chrome and homepage, Read

## Knowledge Gaps
- **6 isolated node(s):** `NODE_ENV`, `NEXT_PUBLIC_APP_URL`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_NAME`, `RFC-4180` (+1 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 812 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `content-page-view.tsx` to `razorpay.ts`, `react`, `client.ts`, `(store)/layout.tsx`, `site-header-client.tsx`, `guards.ts`, `requireStaffPage`, `EmptyState`, `Button`, `drizzle-orm`, `services/admin-content.ts`, `zod`, `package.json`, `dashboard-charts.tsx`, `actions/cart.ts`, `services/admin-sellers.ts`, `Notes`, `cn`, `actions/account.ts`, `localities-manager.tsx`, `product-gallery.tsx`, `services/admin-localities.ts`, `requireStaff`, `categories/[slug]/page.tsx`, `enforceRateLimit`, `(store)/page.tsx`, `requireUserPage`, `Post-Phase-15 Storefront, Cart & PIN Fixes (2026-12-14)`, `can`, `validators/admin-catalog.ts`, `devDependencies`, `validators/admin-inventory.ts`, `services/checkout.ts`, `roles.ts`, `wishlist-button.tsx`, `validators/settings.ts`, `Skeleton`, `admin/coupons.ts`, `Logo`, `better-auth`, `app/layout.tsx`, `phase12-admin-ops.test.ts`, `storage/index.ts`, `inbox.ts`, `login/page.tsx`, `services/settings.ts`, `account/orders/[id]/invoice/page.tsx`, `pitch/page.tsx`, `actions/checkout.ts`, `config.ts`, `checkout/page.tsx`, `recently-viewed.tsx`, `requireUser`, `admin-settings.ts`, `admin-shell.tsx`, `register/page.tsx`, `footer.tsx`, `account/orders/[id]/page.tsx`, `export/route.ts`?**
  _High betweenness centrality (0.127) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Button()` (e.g. with `Core components (build in `src/components/*`)` and `Notes`) actually correct?**
  _`Button()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `NODE_ENV`, `NEXT_PUBLIC_APP_URL`, `BETTER_AUTH_URL` to the rest of the system?**
  _6 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `react` be split into smaller, more focused modules?**
  _Cohesion score 0.07974756167527251 - nodes in this community are weakly interconnected._
- **Why does `Button()` connect `Button` to `react`, `site-header-client.tsx`, `ImageUploader`, `requireStaffPage`, `EmptyState`, `dashboard-charts.tsx`, `Notes`, `cn`, `actions/account.ts`, `BannersManager`, `localities-manager.tsx`, `categories/[slug]/page.tsx`, `(store)/page.tsx`, `Post-Phase-15 Storefront, Cart & PIN Fixes (2026-12-14)`, `can`, `CheckoutClient`, `ProductForm`, `Skeleton`, `Logo`, `login/page.tsx`, `account/orders/[id]/invoice/page.tsx`, `PincodeChecker`, `pitch/page.tsx`, `actions/checkout.ts`, `admin-shell.tsx`, `register/page.tsx`, `input-group.tsx`, `footer.tsx`, `account/orders/[id]/page.tsx`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `assertCan()` (e.g. with `new-admin-module.md` and `Hard rules`) actually correct?**
  _`assertCan()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Should `client.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.07965860597439545 - nodes in this community are weakly interconnected._
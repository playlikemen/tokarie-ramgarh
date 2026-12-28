# Graph Report - tokarie-ramgarh  (2026-12-28)

## Corpus Check
- 435 files · ~244,653 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 57 file(s) not represented in the graph (top: (none) 54, .example 1, .css 1)

## Summary
- 2752 nodes · 10422 edges · 115 communities (101 shown, 14 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 261 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8c4b28a3`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Button
- services/admin-orders.ts
- client.ts
- cn
- drizzle-orm
- guards.ts
- Breadcrumbs
- EmptyState
- Badge
- (store)/page.tsx
- can
- services/admin-content.ts
- assertCan
- package.json
- account/orders/[id]/invoice/page.tsx
- dashboard-charts.tsx
- actions/cart.ts
- services/admin-sellers.ts
- validators/admin-orders.ts
- placeOrder
- categories/[slug]/page.tsx
- content-manager.tsx
- actions/account.ts
- relations.ts
- Input
- Notes
- inventory-manager.tsx
- audit
- env
- utils.ts
- env
- services/admin-localities.ts
- Skeleton
- schema/orders.ts
- zod
- rate-limit.ts
- next
- account/page.tsx
- pdp-purchase-panel.tsx
- errors.ts
- validators/admin-catalog.ts
- devDependencies
- product-form.tsx
- inventory/page.tsx
- actions/checkout.ts
- components.json
- cf-strip-cache-components.mjs
- requireUser
- roles.ts
- wishlist-button.tsx
- Ramgarh की Tokrie — Original Product Brief (source of truth)
- can.ts
- db
- scripts
- ProductForm
- compilerOptions
- README.md
- products/page.tsx
- admin/coupons.ts
- BannersManager
- sell-with-us-form.tsx
- order-timeline.tsx
- better-auth
- app/layout.tsx
- e2e-db.ts
- Ramgarh की Tokrie — Store Owner & Admin Handbook
- analytics.ts
- suggest/route.ts
- 02 — Database Schema (Drizzle / PostgreSQL)
- account/orders/page.tsx
- 03 — Design System
- messaging.ts
- Permission
- log.ts
- security-validators.test.ts
- orders-table.tsx
- 04 — Routes & Pages
- Ramgarh की Tokrie — Agent Guide
- 01 — Architecture
- 05 — Commerce Flows (cart → checkout → payment → fulfilment)
- 09 — Local Setup & Deployment
- Build Ramgarh की Tokrie end to end
- deploy-cloudflare.sh
- submissions/page.tsx
- 06 — Admin Panel, RBAC & Audit
- 08 — Seed Data & Demo-Content Policy
- eslint.config.mjs
- allowBuilds
- Tasks
- Phase 03 — Seed data and admin bootstrap
- banners/page.tsx
- Phase 02 — Design system, shared components, layouts
- Phase 10 — Admin products, categories, inventory
- Phase 11 — Admin orders, customers, coupons, reviews
- Phase 12 — Sellers, submissions, localities, content, settings, staff, roles, audit
- Phase 13 — SEO, performance, accessibility
- Phase 14 — Test suite completion and security review
- Phase 15 — Documentation and launch prep
- Phase 09 — Admin shell and dashboard
- admin/orders/[id]/page.tsx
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

## God Nodes (most connected - your core abstractions)
1. `next` - 178 edges
2. `cn()` - 172 edges
3. `Button()` - 167 edges
4. `assertCan()` - 162 edges
5. `react` - 136 edges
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

## Communities (115 total, 14 thin omitted)

### Community 0 - "Button"
Cohesion: 0.06
Nodes (60): class-variance-authority, lucide-react, react, sonner, RootError(), FLOW_STEPS, MANAGED_SERVICES, metadata (+52 more)

### Community 1 - "services/admin-orders.ts"
Cohesion: 0.07
Nodes (55): GET(), isAuthorizedCron(), POST(), RazorpayWebhookPayload, NotificationsListProps, SerializedOrderDetail, env, optionalEmail (+47 more)

### Community 2 - "client.ts"
Cohesion: 0.05
Nodes (56): server-only, hasFlag(), runPurgeDemo(), Database, DbOrTx, DrizzleDb, errorMessage(), globalForDb (+48 more)

### Community 3 - "cn"
Cohesion: 0.06
Nodes (59): ADMIN_NAV_GROUPS, AdminBadgeKey, AdminNavBadges, AdminNavGroup, AdminNavList(), AdminShell(), buildBreadcrumbSegments(), groupPermissions() (+51 more)

### Community 4 - "drizzle-orm"
Cohesion: 0.12
Nodes (46): drizzle-orm, vitest, generateMetadata(), db, categories, ExternalBuyLink, productImages, products (+38 more)

### Community 5 - "guards.ts"
Cohesion: 0.08
Nodes (47): main(), promptForMissing(), readArg(), auth, AuthInstance, AuthSession, loadStaffContextForUser(), SessionUser (+39 more)

### Community 6 - "Breadcrumbs"
Cohesion: 0.07
Nodes (54): AdminAuditLogsPage(), AuditLogsContent(), metadata, readParam(), SearchParamsInput, AdminCategoriesPage(), CategoriesContent(), metadata (+46 more)

### Community 7 - "EmptyState"
Cohesion: 0.09
Nodes (45): AddressManager(), OrderActionsProps, RazorpayCheckoutInstance, RazorpaySuccessResponse, RazorpayWindow, ConfirmDialog(), ConfirmDialogProps, AuditLogsViewer() (+37 more)

### Community 8 - "Badge"
Cohesion: 0.07
Nodes (52): formatDateOnly(), formatDateTime(), isSafeHttpUrl(), metadata, OrderDetailContent(), OrderDetailPage(), AdminOrderInvoiceContent(), AdminOrderInvoicePage() (+44 more)

### Community 9 - "(store)/page.tsx"
Cohesion: 0.07
Nodes (45): Mobile Native App UX & Admin-Managed Banner/Flyer Carousels, Done when, Phase 04 — Storefront chrome and homepage, Read, Tasks, AuthLayout(), NotFound(), AnnouncementSlot() (+37 more)

### Community 10 - "can"
Cohesion: 0.07
Nodes (49): AdminCouponsContent(), AdminCouponsPage(), metadata, AdminCustomerDetailContent(), AdminCustomerDetailPage(), metadata, AdminCustomersContent(), AdminCustomersPage() (+41 more)

### Community 11 - "services/admin-content.ts"
Cohesion: 0.07
Nodes (49): handleSaveAnnouncement(), handleSaveCollection(), handleSaveHomepage(), handleSavePage(), handleSaveTestimonial(), ContentManagerProps, AnnouncementBarProps, updateAnnouncementSettingsAction (+41 more)

### Community 12 - "assertCan"
Cohesion: 0.08
Nodes (49): 2. Authorization & Data Scoping, handleGenerateResetLink(), handleStatusToggle(), handleDeleteCollection(), handleDeleteTestimonial(), handleDeleteLocality(), handleDeleteZone(), handleNotesSubmit() (+41 more)

### Community 13 - "package.json"
Cohesion: 0.05
Nodes (53): bugs, url, dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, cmdk@^1.1.1, cn@^0.5.2, drizzle-orm@^0.45.4 (+45 more)

### Community 14 - "account/orders/[id]/invoice/page.tsx"
Cohesion: 0.07
Nodes (41): Final Summary, Final Verification Snapshot (2026-12-07), Phases, Post-Phase-15 Deployment, Branding & Media Updates, PROGRESS — Ramgarh की Tokrie, formatInvoiceDate(), InvoiceContent(), InvoicePage() (+33 more)

### Community 15 - "dashboard-charts.tsx"
Cohesion: 0.09
Nodes (42): recharts, AdminDashboardPage(), DashboardContent(), formatIstDateInput(), formatShortIstTimestamp(), metadata, COLOR_SWATCHES, PLACEHOLDERS (+34 more)

### Community 16 - "actions/cart.ts"
Cohesion: 0.09
Nodes (43): CartPage(), CartPageContent(), metadata, QuantityStepperProps, CartHydrator(), CartHydratorClient(), emit(), hydrateCartCount() (+35 more)

### Community 17 - "services/admin-sellers.ts"
Cohesion: 0.08
Nodes (41): handleQuickVerify(), handleRejectVerification(), handleSave(), handleToggleStatus(), handleSubmit(), handleConfirm(), slugify(), createSellerAction (+33 more)

### Community 18 - "validators/admin-orders.ts"
Cohesion: 0.07
Nodes (39): LocaleContext, LocaleContextValue, LocaleProvider(), readClientLocale(), subscribeLocale(), LOCALE_COOKIE, LOCALE_STORAGE_KEY, parseLocale() (+31 more)

### Community 19 - "placeOrder"
Cohesion: 0.07
Nodes (40): Code standards, Commerce & security rules, Checkout (requires login), 07 — Security, SEO, Performance, Accessibility, Testing, Accessibility, Performance budgets, Security checklist (each item must be true before launch), SEO (+32 more)

### Community 20 - "categories/[slug]/page.tsx"
Cohesion: 0.09
Nodes (38): Acceptance criteria (from brief §19), CategoryContent(), CategorySlugPage(), generateMetadata(), generateStaticParams(), metadata, SearchContent(), SearchPage() (+30 more)

### Community 21 - "content-manager.tsx"
Cohesion: 0.09
Nodes (30): CollectionRow, openEditCollection(), ContentPageRow, PickerData, TestimonialRow, toDatetimeLocalValue(), buildLocalityTree(), visit() (+22 more)

### Community 22 - "actions/account.ts"
Cohesion: 0.08
Nodes (39): handleConfirmDelete(), handleSetDefault(), formatNotificationTime(), NotificationsList(), handleMarkAllRead(), handleMarkRead(), ProfileForms(), handlePasswordSubmit() (+31 more)

### Community 23 - "relations.ts"
Cohesion: 0.05
Nodes (39): cartItems, carts, reviews, wishlistItems, wishlists, reviewStatusEnum, accountRelations, cartItemsRelations (+31 more)

### Community 24 - "Input"
Cohesion: 0.12
Nodes (25): Tasks, FormSection(), FormSectionProps, ImageUploader(), RoleCardEditor(), CreateSellerSheet(), LocalityOption, SellersTable() (+17 more)

### Community 25 - "Notes"
Cohesion: 0.08
Nodes (34): Core components (build in `src/components/*`), Notes, Tasks, Done when, Phase 05 — Catalog, filters and search, Read, Tasks, ChartCard() (+26 more)

### Community 26 - "inventory-manager.tsx"
Cohesion: 0.13
Nodes (29): Admin UX standards, radix-ui, StyleguideInteractive(), DataTable(), DataTableColumn, DataTableProps, buildAdminInventoryHref(), formatDateTime() (+21 more)

### Community 27 - "audit"
Cohesion: 0.12
Nodes (34): handleSave(), createCategoryAction, invalidateCategoryTags(), updateCategoryAction, createCouponAction, updateCouponAction, createCategory(), deleteCategory() (+26 more)

### Community 28 - "env"
Cohesion: 0.06
Nodes (35): concurrency, cancel-in-progress, group, env, name, runs-on, steps, timeout-minutes (+27 more)

### Community 29 - "utils.ts"
Cohesion: 0.10
Nodes (25): Mobile E2E Overflow Fix, Storefront Polish & Cloudflare ISR Pipeline, Done when, Phase 06 — Product page, sellers, local discovery, wishlist, content pages, Read, Tasks, buildJsonLd(), formatDate(), generateMetadata() (+17 more)

### Community 30 - "env"
Cohesion: 0.06
Nodes (34): BETTER_AUTH_SECRET, BETTER_AUTH_URL, CRON_SECRET, DATABASE_URL, NEXT_PUBLIC_APP_URL, POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER (+26 more)

### Community 31 - "services/admin-localities.ts"
Cohesion: 0.12
Nodes (31): handleCsvImport(), handleSaveLocality(), bulkImportZonesAction, createLocalityAction, saveDeliveryZoneAction, updateLocalityAction, bulkImportDeliveryZones(), BulkImportZonesResult (+23 more)

### Community 32 - "Skeleton"
Cohesion: 0.12
Nodes (24): metadata, NotificationsContent(), NotificationsPage(), LoginContent(), LoginPage(), metadata, metadata, RegisterContent() (+16 more)

### Community 33 - "schema/orders.ts"
Cohesion: 0.10
Nodes (27): coupons, actorTypeEnum, couponScopeEnum, couponTypeEnum, deliveryStatusEnum, inventoryReasonEnum, localityTypeEnum, notificationChannelEnum (+19 more)

### Community 34 - "zod"
Cohesion: 0.10
Nodes (23): Hard rules, zod, GET(), QuerySchema, runCheck(), ActionError, ActionResult, err() (+15 more)

### Community 35 - "rate-limit.ts"
Cohesion: 0.11
Nodes (27): handleSaveAddress(), resetForm(), handleCancelSubmit(), handleReturnSubmit(), handleSubmit(), cancelCustomerOrderAction, requestReturnOrderAction, saveAddressAction (+19 more)

### Community 36 - "next"
Cohesion: 0.10
Nodes (22): CONTENT_SECURITY_POLICY, nextConfig, next, generateMetadata(), generateStaticParams(), LocalityDetailContent(), LocalityDetailPage(), metadata (+14 more)

### Community 37 - "account/page.tsx"
Cohesion: 0.10
Nodes (25): AddressesContent(), AddressesPage(), metadata, ACCOUNT_LINKS, AccountGuarded(), AccountLayout(), AccountOverviewContent(), AccountPage() (+17 more)

### Community 38 - "pdp-purchase-panel.tsx"
Cohesion: 0.12
Nodes (25): Post-Phase-15 Storefront, Cart & PIN Fixes (2026-12-14), AddToCartButton(), handleAdd(), AddToCartButtonProps, CartStoreSnapshot, getServerSnapshot(), getSnapshot(), listeners (+17 more)

### Community 39 - "errors.ts"
Cohesion: 0.10
Nodes (22): OrderSummaryProps, DbTransaction, AppError, HTTP_STATUS_BY_CODE, AdminInventoryListResult, VariantInventoryMovementItem, AdminReviewRow, addToCartItem() (+14 more)

### Community 40 - "validators/admin-catalog.ts"
Cohesion: 0.07
Nodes (29): ADMIN_PRODUCT_SORTS, ADMIN_PRODUCT_STOCK_STATES, adminProductListFilterSchema, AdminProductSort, AdminProductStockState, BulkProductsInput, bulkProductsSchema, categoryIdSchema (+21 more)

### Community 41 - "devDependencies"
Cohesion: 0.08
Nodes (25): devDependencies, @axe-core/playwright@^4.14.1, dotenv@^18.0.10, drizzle-kit@^0.31.11, @playwright/test@^1.65.2, tailwindcss@4.3.3, @tailwindcss/postcss@4.3.3, @tailwindcss/turbopack@4.3.3 (+17 more)

### Community 42 - "product-form.tsx"
Cohesion: 0.14
Nodes (24): CategoriesManager(), handleReorder(), handleToggle(), openCreate(), openEdit(), renderCategoryRow(), CategoryFormDraft, draftFromNode() (+16 more)

### Community 43 - "inventory/page.tsx"
Cohesion: 0.11
Nodes (21): AdminInventoryPage(), InventoryContent(), metadata, handleAdjustSubmit(), openHistory(), adjustInventoryAction, getVariantMovementsAction, getVariantInventoryMovements() (+13 more)

### Community 44 - "actions/checkout.ts"
Cohesion: 0.13
Nodes (20): CheckoutSuccessPage(), metadata, SuccessContent(), CheckoutSuccessClient(), failPaymentSchema, pollCheckoutSuccessAction, pollSuccessSchema, quoteCheckoutSchema (+12 more)

### Community 45 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 46 - "cf-strip-cache-components.mjs"
Cohesion: 0.11
Nodes (17): typescript@^5, hasLocalChromium, typescript, CACHE_LIFE_SECONDS, changed, configPath, getCallName(), getDirectiveString() (+9 more)

### Community 47 - "requireUser"
Cohesion: 0.20
Nodes (20): OrderActions(), handleRetryPayment(), handleSwitchToCod(), CheckoutClient(), handlePlaceOrder(), handleRetryPayment(), handleSaveNewAddress(), handleSelectAddress() (+12 more)

### Community 48 - "roles.ts"
Cohesion: 0.13
Nodes (19): handleSave(), saveUpdate(), handlePromote(), createRoleAction, updateRoleAction, promoteStaffAction, updateStaffAction, createCustomRole() (+11 more)

### Community 49 - "wishlist-button.tsx"
Cohesion: 0.16
Nodes (18): WishlistButton(), handleToggle(), WishlistButtonProps, WishlistHydratorClient(), WishlistHydratorClientProps, WishlistHydrator(), currentState, emit() (+10 more)

### Community 50 - "Ramgarh की Tokrie — Original Product Brief (source of truth)"
Cohesion: 0.10
Nodes (21): 10. Local identity, 11. Backend, 12. Code quality, 13. Notifications, 14. SEO, performance, a11y, 15. Security and reliability, 16. Seed data, 17. Routes (+13 more)

### Community 51 - "can.ts"
Cohesion: 0.18
Nodes (18): handleSaveSocial(), handleSaveStore(), SettingsManagerProps, FooterProps, updateDeliverySettingsAction, updateSocialSettingsAction, updateStoreSettingsAction, IntegrationStatusItem (+10 more)

### Community 52 - "db"
Cohesion: 0.11
Nodes (18): container_name, environment, healthcheck, image, ports, restart, volumes, POSTGRES_DB (+10 more)

### Community 53 - "scripts"
Cohesion: 0.11
Nodes (19): scripts, admin:create, build, cf:deploy, cf:tail, db:generate, db:migrate, db:seed (+11 more)

### Community 54 - "ProductForm"
Cohesion: 0.18
Nodes (18): optionalIntInput(), ProductForm(), addExternalLink(), addSpec(), addVariant(), handleNameChange(), handleSubmit(), moveVariant() (+10 more)

### Community 55 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 56 - "README.md"
Cohesion: 0.12
Nodes (13): 10 — Roadmap (build order for Antigravity), Remaining Launch Hardening Items, Security Review — Ramgarh की Tokrie, Summary Verdict, Available Scripts, Creating Your First Admin Account, Documentation, Environment Variables & Honest Degradation (+5 more)

### Community 57 - "products/page.tsx"
Cohesion: 0.20
Nodes (13): AdminEditProductPage(), EditProductContent(), metadata, AdminNewProductPage(), metadata, NewProductContent(), AdminProductsPage(), metadata (+5 more)

### Community 58 - "admin/coupons.ts"
Cohesion: 0.16
Nodes (13): handleToggleActive(), deleteCouponAction, toggleCouponActiveAction, couponBaseFields, CreateCouponInput, createCouponSchema, DeleteCouponInput, deleteCouponSchema (+5 more)

### Community 59 - "BannersManager"
Cohesion: 0.21
Nodes (15): BannersManager(), handleDelete(), handleReorder(), handleSave(), handleSaveSettings(), handleToggleActive(), openDuplicate(), openEdit() (+7 more)

### Community 60 - "sell-with-us-form.tsx"
Cohesion: 0.19
Nodes (12): CATEGORY_LABELS, CERT_LABELS, LocalityOption, SellWithUsForm(), handleSubmit(), SellWithUsFormProps, submitSellerApplicationAction, createSellerSubmission() (+4 more)

### Community 61 - "order-timeline.tsx"
Cohesion: 0.15
Nodes (13): Order tracking UI, Done when, Phase 08 — Auth pages, customer account, order tracking, notifications, Read, Tasks, ACTOR_LABELS, formatTimelineDate(), getSideBranchIcon() (+5 more)

### Community 62 - "better-auth"
Cohesion: 0.13
Nodes (12): better-auth@^1.7.29, Do, Don't, Done when, Phase 00 — Kickoff (no feature code), Read, better-auth, GET (+4 more)

### Community 63 - "app/layout.tsx"
Cohesion: 0.16
Nodes (10): jetbrainsMono, metadata, notoDevanagari, plusJakarta, RootLayout(), viewport, youngSerif, Toaster() (+2 more)

### Community 64 - "e2e-db.ts"
Cohesion: 0.35
Nodes (8): @playwright/test, archiveE2eProductBySlug(), cleanupE2eDeliveryZone(), createE2eSql(), ensureE2eAdminAccount(), ensureE2eDeliveryZone(), getInStockProductSlug(), restockVariantOnHand()

### Community 65 - "Ramgarh की Tokrie — Store Owner & Admin Handbook"
Cohesion: 0.15
Nodes (12): 1. Logging In & Setting Up Staff Accounts, 2. Launching Without Demo Data (Before Opening to Real Customers), 3. Adding Real Ramgarh Sellers & Localities, 4. Managing Products, Variants & Stock, 5. Processing & Fulfilling Orders (`/admin/orders`), 6. Coupons, Reviews & Daily Checks, 7. Quick Pre-Launch Checklist, Creating a Product (`/admin/products/new`) (+4 more)

### Community 66 - "analytics.ts"
Cohesion: 0.22
Nodes (12): maskEmail(), calcDeltaPercent(), DashboardAnalyticsInput, DashboardAnalyticsResult, getDashboardAnalytics(), getIstDayStartUtc(), LowStockDashboardItem, parseDateParam() (+4 more)

### Community 67 - "suggest/route.ts"
Cohesion: 0.24
Nodes (10): 3. Input Validation & Output Encoding, GET(), POST(), normalizeDetails(), toActionError(), toHttpStatus, zodErrorToActionError(), getSearchSuggestions() (+2 more)

### Community 68 - "02 — Database Schema (Drizzle / PostgreSQL)"
Cohesion: 0.18
Nodes (10): 02 — Database Schema (Drizzle / PostgreSQL), Catalog, Content & settings, Critical transactions (implement in services, test them), Engagement, Enums, Geography, Identity & access (+2 more)

### Community 69 - "account/orders/page.tsx"
Cohesion: 0.29
Nodes (10): buildOrdersHref(), formatPlacedDate(), metadata, normalizeFilter(), normalizePage(), ORDER_TABS, OrdersListContent(), OrdersPage() (+2 more)

### Community 70 - "03 — Design System"
Cohesion: 0.20
Nodes (9): 03 — Design System, Accessibility, Anti-patterns (reject in review), Colour tokens (Tailwind v4 `@theme` in `src/app/globals.css`), Imagery, Personality, Spacing, radius, elevation, States checklist (every data view) (+1 more)

### Community 71 - "messaging.ts"
Cohesion: 0.22
Nodes (6): Known Limitations, defaultSmsProvider, defaultWhatsappProvider, MessagingProvider, MessagingSendResult, NoopMessagingProvider

### Community 72 - "Permission"
Cohesion: 0.20
Nodes (10): AdminNavItem, SerializedStaffContext, PermissionInfo, RolesManagerProps, UsersManagerProps, PermissionHolder, Permission, AdminRoleDetail (+2 more)

### Community 73 - "log.ts"
Cohesion: 0.31
Nodes (9): isSensitiveKey(), LogLevel, redactInternal(), redactValue(), sanitizeError(), scrubErrorMessage(), SENSITIVE_SUBSTRINGS, SENSITIVE_TOKENS (+1 more)

### Community 74 - "security-validators.test.ts"
Cohesion: 0.31
Nodes (6): RFC-4180, toCsvRow(), toSafeCsvCell(), externalBuyLinkInputSchema, CreateReviewInput, createReviewSchema

### Community 75 - "orders-table.tsx"
Cohesion: 0.33
Nodes (7): buildOrdersQueryString(), dateFormatter, formatStatusLabel(), OrdersTable(), applyFilters(), buildHref(), OrdersTableProps

### Community 76 - "04 — Routes & Pages"
Cohesion: 0.25
Nodes (7): 04 — Routes & Pages, Account — `src/app/account` (layout requires session; side nav desktop, list mobile), Admin — `src/app/admin` (layout calls `requireStaff()`; each page calls `assertCan(...)`), API route handlers — `src/app/api`, Auth — `src/app/(auth)`, Root files, Storefront — `src/app/(store)` (layout: AnnouncementBar, SiteHeader, Footer, MobileBottomNav)

### Community 77 - "Ramgarh की Tokrie — Agent Guide"
Cohesion: 0.29
Nodes (6): Commands, Next.js upgrade reminders, Ramgarh की Tokrie — Agent Guide, Read first (every session), Stack (fixed — do not swap), This is NOT the Next.js you know

### Community 78 - "01 — Architecture"
Cohesion: 0.29
Nodes (6): 01 — Architecture, Directory layout, Feature flags from env, Layering rules, Seller-dashboard readiness, Stack (decided — do not swap)

### Community 79 - "05 — Commerce Flows (cart → checkout → payment → fulfilment)"
Cohesion: 0.29
Nodes (6): 05 — Commerce Flows (cart → checkout → payment → fulfilment), Cart, Inventory admin, Order status machine — `src/server/services/order-status.ts`, Pricing engine — `src/server/services/pricing.ts`, Search — `src/server/services/search.ts`

### Community 80 - "09 — Local Setup & Deployment"
Cohesion: 0.29
Nodes (6): 09 — Local Setup & Deployment, Launch checklist (client-facing; mirror in README), Live deployment: Cloudflare Workers + Neon (current), Local development, Production (Vercel + Neon + Vercel Blob), Workers-specific behaviour

### Community 81 - "Build Ramgarh की Tokrie end to end"
Cohesion: 0.29
Nodes (6): 1. Read before you write any code, 2. How to work, 3. Host machine notes (this server), 4. Non-negotiables, 5. Finish line, Build Ramgarh की Tokrie end to end

### Community 82 - "deploy-cloudflare.sh"
Cohesion: 0.29
Nodes (5): BETTER_AUTH_URL, NEXT_PUBLIC_APP_NAME, NEXT_PUBLIC_APP_URL, NODE_ENV, deploy-cloudflare.sh script

### Community 83 - "submissions/page.tsx"
Cohesion: 0.43
Nodes (6): AdminSubmissionsPage(), metadata, readParam(), SearchParamsInput, SubmissionsContent(), listSellerSubmissions()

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
Cohesion: 0.33
Nodes (5): Don't, Done when, Phase 01 — Foundation: env, database, auth, RBAC, Read, Tasks

### Community 89 - "Phase 03 — Seed data and admin bootstrap"
Cohesion: 0.33
Nodes (5): Don't, Done when, Phase 03 — Seed data and admin bootstrap, Read, Tasks

### Community 90 - "banners/page.tsx"
Cohesion: 0.53
Nodes (5): AdminBannersPage(), BannersContent(), metadata, listAdminBanners(), getBannerSettings()

### Community 91 - "Phase 02 — Design system, shared components, layouts"
Cohesion: 0.40
Nodes (4): Don't, Done when, Phase 02 — Design system, shared components, layouts, Read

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

### Community 99 - "admin/orders/[id]/page.tsx"
Cohesion: 0.67
Nodes (3): AdminOrderDetailContent(), AdminOrderDetailPage(), metadata

### Community 100 - "repository"
Cohesion: 0.67
Nodes (3): repository, type, url

## Knowledge Gaps
- **6 isolated node(s):** `NODE_ENV`, `NEXT_PUBLIC_APP_URL`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_NAME`, `RFC-4180` (+1 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 800 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `next` to `Button`, `services/admin-orders.ts`, `client.ts`, `cn`, `drizzle-orm`, `guards.ts`, `Breadcrumbs`, `EmptyState`, `Badge`, `(store)/page.tsx`, `can`, `services/admin-content.ts`, `assertCan`, `package.json`, `account/orders/[id]/invoice/page.tsx`, `dashboard-charts.tsx`, `actions/cart.ts`, `services/admin-sellers.ts`, `validators/admin-orders.ts`, `categories/[slug]/page.tsx`, `content-manager.tsx`, `actions/account.ts`, `Input`, `Notes`, `inventory-manager.tsx`, `audit`, `utils.ts`, `services/admin-localities.ts`, `Skeleton`, `zod`, `rate-limit.ts`, `account/page.tsx`, `pdp-purchase-panel.tsx`, `errors.ts`, `product-form.tsx`, `inventory/page.tsx`, `actions/checkout.ts`, `roles.ts`, `wishlist-button.tsx`, `can.ts`, `products/page.tsx`, `admin/coupons.ts`, `sell-with-us-form.tsx`, `better-auth`, `app/layout.tsx`, `suggest/route.ts`, `account/orders/page.tsx`, `orders-table.tsx`, `submissions/page.tsx`, `banners/page.tsx`, `admin/orders/[id]/page.tsx`?**
  _High betweenness centrality (0.114) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Button()` (e.g. with `Core components (build in `src/components/*`)` and `Notes`) actually correct?**
  _`Button()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `NODE_ENV`, `NEXT_PUBLIC_APP_URL`, `BETTER_AUTH_URL` to the rest of the system?**
  _6 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Button` be split into smaller, more focused modules?**
  _Cohesion score 0.05554035567715458 - nodes in this community are weakly interconnected._
- **Why does `Button()` connect `Button` to `cn`, `Breadcrumbs`, `EmptyState`, `Badge`, `(store)/page.tsx`, `account/orders/[id]/invoice/page.tsx`, `dashboard-charts.tsx`, `actions/cart.ts`, `categories/[slug]/page.tsx`, `content-manager.tsx`, `actions/account.ts`, `Input`, `Notes`, `inventory-manager.tsx`, `Skeleton`, `next`, `account/page.tsx`, `pdp-purchase-panel.tsx`, `product-form.tsx`, `actions/checkout.ts`, `requireUser`, `ProductForm`, `products/page.tsx`, `BannersManager`, `sell-with-us-form.tsx`, `account/orders/page.tsx`, `orders-table.tsx`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `assertCan()` (e.g. with `new-admin-module.md` and `Hard rules`) actually correct?**
  _`assertCan()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Should `services/admin-orders.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06686140863356053 - nodes in this community are weakly interconnected._
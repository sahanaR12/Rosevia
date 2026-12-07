# ROSÉVIA — File Map

## Root

- `public/robots.txt` — Crawler rules disallowing `/admin`, `/account`, `/cart`, `/checkout`.
- `database_setup.sql` — Consolidated PostgreSQL + RLS + Storage setup script (Sections 1–27 Phase 1; Section 28 Phase 2 delta).
- `package.json` / `package-lock.json`, `vite.config.js`, `vercel.json`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `.gitignore`, `.env.example`, `.env.local` (gitignored), `index.html`.

## Application (`src/`)

- `src/main.jsx`, `src/index.css`, `src/styles/tokens.css`, `src/styles/editorial.css`
- `src/app/App.jsx`, `src/app/AppRouter.jsx`, `src/app/routeMap.js`
- `src/lib/env.js`, `src/lib/env.test.js`, `src/lib/supabase.js`, `src/lib/money.js`, `src/lib/money.test.js`
- `src/utils/validation.js`, `src/utils/validation.test.js`, `src/utils/formatters.js`, `src/utils/seo.js`, `src/utils/seo.test.js`
- `src/hooks/useAsyncQuery.js`
- `src/components/SkipLink.jsx`, `Button.jsx`, `Badge.jsx`, `FormFields.jsx`, `DataState.jsx`, `Modal.jsx`, `ConfirmDialog.jsx`, `Pagination.jsx`
- `src/services/adminClient.js`, `storageService.js`, `storageService.test.js`, `catalogueService.js`, `inventoryService.js`, `salesService.js`, `settingsService.js`, `storefrontService.js`
- `src/features/auth/useAuth.js`, `AuthContext.jsx`, `ProtectedOwnerRoute.jsx`, `ProtectedOwnerRoute.test.jsx`, `ProtectedCustomerRoute.jsx`, `LoginPage.jsx`, `CustomerAuthPages.jsx`
- `src/features/storefront/useStore.js`, `StoreContext.jsx`, `StorefrontLayout.jsx`, `ProductCard.jsx`, `HomePage.jsx`, `ShopPage.jsx`, `ProductDetailPage.jsx`, `WishlistPage.jsx`, `CartPage.jsx`, `CheckoutPage.jsx`, `FragranceFinderPage.jsx`, `AccountPages.jsx`, `InfoPages.jsx`, `Storefront.test.jsx`
- `src/features/admin/AdminLayout.jsx`, `DashboardPage.jsx`, `ProductsPage.jsx`, `CategoriesPage.jsx`, `BrandPage.jsx`, `InventoryPage.jsx`, `SuppliersPage.jsx`, `OrdersPage.jsx`, `CustomersPage.jsx`, `ReviewsPage.jsx`, `CouponsPage.jsx`, `InvoicesPage.jsx`, `ContentPage.jsx`, `SettingsPage.jsx`, `ActivityPage.jsx`, `ProfilePage.jsx`, `AdminModules.test.jsx`
- `src/test/setup.js`

## Reference & Memory

- `ref/` — `DESIGN.md`, `PROJECT_OVERVIEW.md`, reference screenshot.
- `.ai/` — All 13 project memory files.

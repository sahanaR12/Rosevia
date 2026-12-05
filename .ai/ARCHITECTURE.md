# ROSÉVIA — Architecture

## Application Organization (JavaScript + Vite + React)

- `src/app/` — App bootstrap (`App.jsx`), lazy-loaded Storefront + Owner Admin router (`AppRouter.jsx`), admin navigation map (`routeMap.js`).
- `src/components/` — Shared accessible UI kit (`Button`, `Badge`, `FormFields`, `DataState`, `Modal`, `ConfirmDialog`, `Pagination`, `SkipLink`).
- `src/features/auth/` — Shared `AuthProvider` (`AuthContext.jsx`, `useAuth.js`), `ProtectedOwnerRoute` (`/admin/*`), `ProtectedCustomerRoute` (`/account/*`), `LoginPage` (`/admin/login`), `CustomerAuthPages` (`/login`, `/register`).
- `src/features/storefront/` — `StoreContext.jsx` / `useStore.js`, `StorefrontLayout.jsx`, `ProductCard.jsx`, `HomePage.jsx`, `ShopPage.jsx`, `ProductDetailPage.jsx`, `WishlistPage.jsx`, `CartPage.jsx`, `CheckoutPage.jsx`, `FragranceFinderPage.jsx`, `AccountPages.jsx`, `InfoPages.jsx`.
- `src/features/admin/` — Preserved owner-only console (`AdminLayout` + 15 `/admin/*` pages).
- `src/services/` — `storefrontService.js` (public catalogue, RPCs, wishlist/cart, customer profile/addresses/orders) plus Phase 1 admin services (`adminClient.js`, `storageService.js`, `catalogueService.js`, `inventoryService.js`, `salesService.js`, `settingsService.js`).

## Security & Privacy Boundaries

1. **Strict Admin Isolation:** `/admin/*` requires `public.user_roles.role === 'owner'`. Customer signup via `handle_new_user()` creates `'customer'` role only.
2. **Authoritative Backend Pricing & Stock:** Cart lines store only `variant_id`, `quantity`, and `gift_wrap`; `revalidateCartLines` fetches authoritative prices & active status from Supabase; `get_public_variant_availability()` exposes `in_stock` boolean / `stock_state` without leaking warehouse counts or thresholds.
3. **Server-Side Coupon & Review Validation:** `validate_coupon_for_cart` and `submit_customer_review` run as `SECURITY DEFINER` RPCs.
4. **Pre-Order Checkout Gate:** Final order placement remains disabled until shipping, GST/tax, and payment gateway rules are confirmed.

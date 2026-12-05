# ROSÉVIA — Decisions Log

## ADR-001: JavaScript Stack Alignment (IMPLEMENTED)

- **Status:** Implemented
- **Decision:** React 19 + Vite 8 + JavaScript (`.js`/`.jsx`) + Tailwind CSS v4 + custom CSS (`tokens.css`, `editorial.css`) + Zod + ESLint 9 (`jsx-a11y`, `react-hooks`).

## ADR-002: Single Consolidated `database_setup.sql` + Phase 2 Section 28 Delta (IMPLEMENTED / PENDING EXECUTION OF SECTION 28)

- **Status:** Sections 1–27 confirmed executed & verified by owner (`fwoiyoeydffhqryqkaxx.supabase.co`). Section 28 added as an idempotent Phase 2 delta for owner execution.
- **Decision:** Never weaken admin RLS; expose storefront-safe brand/stock/coupon/review operations through `SECURITY DEFINER` RPCs (`get_public_store_profile`, `get_public_variant_availability`, `validate_coupon_for_cart`, `submit_customer_review`) and customer-owned tables (`wishlists`, `wishlist_items`, `carts`, `cart_items`).

## ADR-003: Exact Integer Minor-Unit Money (`bigint`) (PROPOSED — INR Pending Confirmation)

- **Status:** Proposed (`currency_confirmed = false`)
- **Decision:** All selling prices, MRPs, discounts, and order totals use exact integer minor units (`paise` for proposed INR).

## ADR-004: Phase 2 Owner Approvals (CONFIRMED — 2026-12-04)

- **Database Status:** Owner confirmed `database_setup.sql` (Sections 1–27) executed cleanly and verified Section 26.
- **Checkout Scope:** Pre-order review, validation, coupon check, and gift-message preparation only; final order placement remains **disabled** until shipping, GST/tax, and payment gateway rules are confirmed.
- **Approved Optional Storefront Routes:**
  - `/about` (driven by owner `content_blocks` / `store_settings`)
  - `/contact` (driven strictly by verified `store_settings` support contact; no fabricated phone/email)
  - `/fragrance-finder` (deterministic matching using real owner-maintained product attributes)
  - Customer review submission (`submit_customer_review` RPC, defaulting to `pending` moderation)
- **Explicitly Excluded:** Staff panel, payment gateway integration, newsletter signup, loyalty/referral/WhatsApp/Instagram automation, and fabricated business facts.

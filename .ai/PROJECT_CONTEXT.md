# ROSÉVIA — Project Context

## Brand & Business Identity (CONFIRMED)

- **Brand:** ROSÉVIA / ROSÉVIA Perfumes
- **Tagline:** _Wear Your Signature._
- **Business Model:** Single-brand D2C e-commerce store selling ROSÉVIA's own manufactured perfumes (NOT a multi-vendor marketplace).
- **Initial Operating Region:** Karnataka, India.
- **Initial Website Manager:** Owner only (staff panel inactive / deferred).
- **Target Age Group:** Young adults (18–30); final gender positioning undecided.
- **Planned Bottle Sizes:** `30 ml`, `50 ml`, `100 ml` (only where offered as a variant).
- **Initial Language:** English (`en`).
- **Proposed Currency:** INR (paise minor units), pending production confirmation.

## Selected Phase 1 Stack (CONFIRMED)

- **Frontend:** React 19 + Vite 8 + JavaScript (`.js`/`.jsx`) + React Router 7 + Zod + Lucide React
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) + custom CSS (`src/styles/tokens.css`, `src/styles/editorial.css`)
- **Backend / DB / Auth / Storage:** Supabase PostgreSQL (`database_setup.sql` at project root)
- **Quality Tooling:** ESLint 9 (`jsx-a11y`, `react-hooks`), Prettier, Vitest + React Testing Library

## Source Authority

- `ref/PROJECT_OVERVIEW.md`
- `ref/DESIGN.md`
- `ref/E-commerce Website Design Inspiration _ Modern Online Store UI UX.jpg`

## Scope Classification

- **CONFIRMED (Phase 1):** Owner-only admin auth & protected routes, dashboard, products/variants/images, categories & subcategories, ROSÉVIA brand profile, variant-level inventory & RPC stock movements, orders & status history, customer directory, review moderation, coupons, homepage content/banners, activity/audit logs, notifications, disabled tax/shipping/invoice configuration views, and consolidated `database_setup.sql`.
- **PROPOSED:** Raw-material/bottle/packaging/service `suppliers` directory; `INR` minor-unit representation; suggested category names (NOT seeded into live DB).
- **PENDING OWNER DECISION:** GST registration/rates/HSN/SAC, payment gateway & COD rules, shipping partner/rates, return/refund policy, production currency confirmation, product catalogue & original photos, legal entity details, supplier workflow confirmation, single vs. multi-category assignment.
- **NOT IN PHASE 1:** Customer-facing storefront, guest checkout, customer portal, staff login/panel, live payment gateway, live courier API, live GST tax calculation/issuance, production deployment.

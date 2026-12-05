# ROSÉVIA — Development Rules

Non-negotiable engineering, security, accessibility, and documentation rules for all contributors and AI coding agents:

1. **Inspect before changing:** Verify workspace files, configuration, and `.ai/` state before editing.
2. **Preserve user work:** Never discard uncommitted files or run destructive cleanup commands without explicit approval.
3. **No invented business facts:** Never fabricate products, fragrance notes, ingredients, prices, stock, reviews, ratings, discounts, delivery promises, legal details, GSTINs, or credentials.
4. **Source authority & conflict logging:** Treat `ref/DESIGN.md` and `ref/PROJECT_OVERVIEW.md` as authority. Log conflicts in `.ai/DECISIONS.md` and ask the owner; never silently reconcile.
5. **No exposed secrets:** Never put `SUPABASE_SERVICE_ROLE_KEY`, payment keys, or webhook secrets in `VITE_*` variables, frontend code, Git, or `.ai/` docs.
6. **Mandatory Supabase RLS:** Every table exposed via Supabase APIs must have RLS enabled and positive/negative policy tests. Never rely solely on UI hiding for authorization.
7. **Trusted server boundaries:** Payment intent creation/verification, webhook signature verification, refunds, coupon redemption validation, guest order lookup, and atomic stock reservation belong in server-side Edge Functions or trusted DB transactions.
8. **No fake functionality:** No simulated payment success, fake CRUD, hard-coded analytics, or `localStorage` pretending to be the database.
9. **Versioned migrations only:** All schema, RLS, and storage policy changes live in `supabase/migrations/`. Never apply production migrations without owner approval.
10. **Exact money math:** Store monetary values in integer minor units (`bigint` in SQL, safe integers in TypeScript via `src/lib/money.ts`). Never use binary floating point for money.
11. **Immutable order snapshots:** Orders and order items must snapshot product name, SKU, volume (`ml`), unit price, discounts, tax, shipping, and addresses at order time.
12. **Explicit state transitions:** Validate state machines for orders, payments, refunds, shipments, and returns.
13. **WCAG 2.2 AA accessibility:** Semantic landmarks, single `<h1>` per page, visible focus indicators, keyboard navigation, labelled forms, and `prefers-reduced-motion` support.
14. **Verify before claiming:** Run `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd test`, and `npm.cmd run build` after final edits and report exact outputs honestly.
15. **Keep `.ai/` current:** Update relevant `.ai/` files in the same work unit and always leave one precise executable next action in `.ai/CURRENT_STATE.md`.

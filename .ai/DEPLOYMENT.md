# ROSÉVIA — Deployment & Environments

**Status:** Not deployed. No hosting provider or production Supabase project is confirmed yet.

## Environments

1. **Local:** `npm.cmd run dev` (`http://localhost:5173`) + optional local Supabase (`supabase/config.toml`).
2. **Development / Staging (Pending):** Dedicated non-production Supabase project and preview hosting environment.
3. **Production (Pending Owner Approval):** Separate production Supabase project, verified domain + HTTPS, backups, monitoring, and rollback plan.

## Environment Variable Names (Never Store Values Here)

### Frontend (Public — `.env.local` / Hosting Public Env)

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY` (or `VITE_SUPABASE_ANON_KEY`)
- `VITE_APP_ENV`

### Server-Side Only (Supabase Edge Function Secrets)

- `SUPABASE_SERVICE_ROLE_KEY`
- `PAYMENT_GATEWAY_KEY_ID` _(when gateway selected in Phase 5)_
- `PAYMENT_GATEWAY_KEY_SECRET` _(when gateway selected in Phase 5)_
- `PAYMENT_WEBHOOK_SECRET` _(when gateway selected in Phase 5)_

## Hosting & SPA Routing

- `vercel.json` configures `buildCommand: "npm run build"`, `outputDirectory: "dist"`, and SPA fallback rewrites (`/(.*) -> /index.html`) so direct routes (`/shop`, `/admin`, `/products/:slug`) do not 404 on Vercel.

## Release & Rollback Rules

- Never run `supabase db push` or apply migrations to production without owner approval.
- Hosting provider (Vercel is only a candidate, not selected) must be confirmed by the owner in Phase 6.
- Database backup and restore drill must pass before production launch.

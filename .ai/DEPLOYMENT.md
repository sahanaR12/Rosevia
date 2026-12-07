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
- `VITE_APP_URL` (canonical public origin, e.g. `https://rosevia-six.vercel.app`, no trailing slash)

### Server-Side Only (Supabase Edge Function Secrets)

- `SUPABASE_SERVICE_ROLE_KEY`
- `APP_URL` (canonical public origin for Edge Function CORS allowlist)
- `RAZORPAY_KEY_ID` (test mode `rzp_test_...` first; live mode only after owner approval)
- `RAZORPAY_KEY_SECRET` (never expose to browser)
- `RAZORPAY_WEBHOOK_SECRET` (never expose to browser)
- `RESEND_API_KEY` / `NOTIFICATION_FROM_EMAIL` (optional, if email provider enabled)

## Supabase Auth & Razorpay Setup Checklist

1. **Supabase Auth Dashboard (Authentication → URL Configuration):**
   - Set **Site URL** to your verified `VITE_APP_URL` (e.g. `https://rosevia-six.vercel.app`).
   - Add **Redirect URLs**: `<VITE_APP_URL>/account`, `<VITE_APP_URL>/reset-password`, and `http://localhost:5173/**` for local dev.
2. **Database Migration (Manual SQL Editor):**
   - Run `supabase/migrations/202612070001_phase8_razorpay_tax_shipping_invoices.sql` in Supabase SQL Editor and verify RLS `rowsecurity = true` on all new tables.
3. **Edge Functions & Secrets:**
   - Set secrets via `supabase secrets set APP_URL=... RAZORPAY_KEY_ID=... RAZORPAY_KEY_SECRET=... RAZORPAY_WEBHOOK_SECRET=...`.
   - Deploy `create-razorpay-order`, `verify-razorpay-payment`, `razorpay-webhook`, `reconcile-razorpay-payment`, `create-razorpay-refund`.
4. **Razorpay Dashboard (Test Mode First):**
   - Add Webhook URL: `https://<supabase-project-ref>.supabase.co/functions/v1/razorpay-webhook` with `RAZORPAY_WEBHOOK_SECRET`.
   - Subscribe to events: `payment.captured`, `payment.failed`, `refund.processed`, `refund.failed`.

## Hosting & SPA Routing

- `vercel.json` configures `buildCommand: "npm run build"`, `outputDirectory: "dist"`, and SPA fallback rewrites (`/(.*) -> /index.html`) so direct routes (`/shop`, `/admin`, `/products/:slug`) do not 404 on Vercel.

## Release & Rollback Rules

- Never run `supabase db push` or apply migrations to production without owner approval.
- Hosting provider (Vercel is only a candidate, not selected) must be confirmed by the owner in Phase 6.
- Database backup and restore drill must pass before production launch.

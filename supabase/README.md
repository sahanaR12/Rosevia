# ROSÉVIA Supabase Setup

This directory holds the local Supabase configuration and versioned SQL migrations.

- **Status:** Phase 1 draft / proposal (`0001_initial_schema.sql`).
- **Not yet applied:** Do not link or push to a production Supabase project without explicit owner approval of `.ai/DATABASE_SCHEMA.md` and `.ai/DECISIONS.md`.
- **Secrets:** Never commit `.env` or service-role keys. Edge Function secrets belong in Supabase project secrets (`supabase secrets set`).

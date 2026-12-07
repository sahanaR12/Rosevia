-- =============================================================================
-- SECTION 1: HEADER, PURPOSE, PREREQUISITES & EXECUTION WARNINGS
-- =============================================================================
-- Project:       ROSÉVIA Perfumes ("Wear Your Signature.")
-- Deliverable:   database_setup.sql (Single Consolidated Phase 1 Setup Script)
-- Target Engine: Supabase PostgreSQL 15+
--
-- PURPOSE:
--   Creates the complete Phase 1 relational schema, constraints, indexes,
--   RPC functions, triggers, Row Level Security (RLS) policies, and Storage
--   bucket policies for the ROSÉVIA Owner Admin Panel.
--
-- EXECUTION WARNINGS:
--   1. DO NOT run this against a database with unbacked-up production data.
--   2. The coding agent MUST NOT execute this file. The owner runs it manually
--      in Supabase Dashboard -> SQL Editor.
--   3. Do NOT seed fake products, prices, stock, orders, reviews, or GSTINs.
--   4. No staff login or staff access is enabled in Phase 1 (owner-only).
--   5. Tax/GST, shipping, and invoice issuance remain DISABLED until the
--      owner supplies verified legal/business/provider details.
--
-- IDEMPOTENCY NOTES:
--   - Tables, indexes, triggers, and policies are wrapped or guarded where safe.
--   - If execution fails partway through, inspect the exact error line and fix
--     before re-running rather than blindly wiping an active database.
-- =============================================================================


-- =============================================================================
-- SECTION 2: EXTENSIONS & SCHEMA PREREQUISITES
-- =============================================================================
create extension if not exists pgcrypto;


-- =============================================================================
-- SECTION 3: ENUMS & DOMAIN LOOKUP CONSTRAINTS
-- Note: Changing enum values in PostgreSQL requires ALTER TYPE ... ADD VALUE
-- (cannot remove values easily without recreating). Kept to stable core states.
-- =============================================================================
do $$ begin
  create type public.user_role_type as enum ('customer', 'owner');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.product_status_type as enum ('draft', 'active', 'archived');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.stock_movement_type as enum (
    'opening_stock',
    'restock',
    'adjustment',
    'damage_loss',
    'sample_allocation',
    'return_restock'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.order_status_type as enum (
    'pending_payment',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'return_requested',
    'returned',
    'refunded'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.payment_status_type as enum (
    'unpaid',
    'pending',
    'authorized',
    'paid',
    'failed',
    'refunded',
    'partially_refunded'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.review_status_type as enum ('pending', 'approved', 'hidden', 'rejected');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.discount_type as enum ('percentage', 'fixed_minor');
exception when duplicate_object then null;
end $$;


-- =============================================================================
-- SECTION 4: COMMON TIMESTAMP / HELPER FUNCTIONS
-- =============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;


-- =============================================================================
-- SECTION 5: USER PROFILES & OWNER-ONLY ROLE STRUCTURES
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  phone text,
  preferred_language text not null default 'en' check (preferred_language in ('en')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role_type not null default 'customer',
  assigned_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Trusted server-side owner authorization check.
-- Never trusts browser-supplied flags or profile columns.
create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role::text = 'owner'
  );
$$;

-- Automatically creates a customer profile + customer role on auth signup.
-- NEVER promotes any signup to 'owner'. Initial owner must be provisioned manually.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '')
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'customer')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text,
  recipient_name text not null,
  phone text not null,
  line1 text not null,
  line2 text,
  city text not null,
  state text not null,
  postal_code text not null,
  country_code text not null default 'IN',
  is_default boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);


-- =============================================================================
-- SECTION 6: STORE / BRAND SETTINGS & DISABLED TAX / SHIPPING CONFIGS
-- =============================================================================
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  brand_name text not null default 'ROSÉVIA',
  website_name text not null default 'ROSÉVIA Perfumes',
  tagline text not null default 'Wear Your Signature.',
  logo_storage_path text,
  public_brand_bio text,
  support_email text,
  support_phone text,
  operating_region text not null default 'Karnataka, India',
  currency_code text not null default 'INR',
  currency_confirmed boolean not null default false,
  gst_enabled boolean not null default false,
  invoice_issuance_enabled boolean not null default false,
  shipping_configured boolean not null default false,
  payment_gateway_configured boolean not null default false,
  cod_enabled boolean not null default false,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default timezone('utc', now())
);

-- Tax configuration placeholder: disabled until GST registration & rates are confirmed
create table if not exists public.tax_configurations (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  tax_regime text not null default 'unconfigured',
  is_gst_registered boolean,
  gstin text,
  legal_business_name text,
  legal_address text,
  registration_state text,
  hsn_code text,
  default_rate_bps integer check (default_rate_bps is null or (default_rate_bps >= 0 and default_rate_bps <= 10000)),
  is_enabled boolean not null default false check (is_enabled = false),
  notes text,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Shipping settings placeholder: unconfigured until carrier & rules are approved; zero secrets
create table if not exists public.shipping_settings (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  fulfilment_mode text not null default 'unconfigured',
  provider_name text,
  origin_region text not null default 'Karnataka, India',
  serviceable_regions text[] not null default array['Karnataka']::text[],
  flat_rate_minor bigint check (flat_rate_minor is null or flat_rate_minor >= 0),
  free_shipping_threshold_minor bigint check (free_shipping_threshold_minor is null or free_shipping_threshold_minor >= 0),
  cod_allowed boolean not null default false,
  is_enabled boolean not null default false check (is_enabled = false),
  notes text,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);


-- =============================================================================
-- SECTION 7: PRODUCT CATEGORIES & SUBCATEGORIES
-- =============================================================================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories (id) on delete restrict,
  name text not null,
  slug text not null unique,
  description text,
  image_storage_path text,
  sort_order integer not null default 0,
  is_active boolean not null default false,
  is_visible boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (parent_id is null or parent_id <> id),
  check (slug = lower(trim(slug)) and slug <> '')
);


-- =============================================================================
-- SECTION 8: PRODUCTS (Single-brand ROSÉVIA catalogue)
-- =============================================================================
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  name text not null,
  slug text not null unique,
  subtitle text,
  description text,
  fragrance_family text,
  concentration text,
  top_notes text,
  heart_notes text,
  base_notes text,
  ingredients text,
  usage_notes text,
  seo_title text,
  seo_description text,
  status public.product_status_type not null default 'draft',
  is_featured boolean not null default false,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (slug = lower(trim(slug)) and slug <> '')
);


-- =============================================================================
-- SECTION 9: PRODUCT VARIANTS (30 ml, 50 ml, 100 ml; exact integer minor units)
-- =============================================================================
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  sku text not null unique,
  barcode text,
  volume_ml integer not null check (volume_ml in (30, 50, 100)),
  price_minor bigint not null check (price_minor >= 0),
  mrp_minor bigint check (mrp_minor is null or mrp_minor >= 0),
  currency_code text not null default 'INR',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (product_id, volume_ml),
  check (sku = upper(trim(sku)) and sku <> '')
);


-- =============================================================================
-- SECTION 10: PRODUCT IMAGES / MEDIA METADATA
-- =============================================================================
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  storage_path text not null,
  alt_text text not null default '',
  is_primary boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);


-- =============================================================================
-- SECTION 11: SUPPLIERS DIRECTORY (Owner-only raw material/packaging/service)
-- Note: Not for customer resellers or multi-vendor marketplace operations.
-- =============================================================================
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  supplier_type text not null check (
    supplier_type in ('raw_material', 'bottle_packaging', 'fragrance_oil', 'service_provider', 'other')
  ),
  contact_name text,
  email text,
  phone text,
  city text,
  state text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);


-- =============================================================================
-- SECTION 12: INVENTORY BALANCES & IMMUTABLE STOCK MOVEMENT LEDGER
-- Note: Cart/checkout stock reservations are deferred until the customer checkout phase.
-- =============================================================================
create table if not exists public.inventory_balances (
  variant_id uuid primary key references public.product_variants (id) on delete cascade,
  stock_on_hand integer not null default 0 check (stock_on_hand >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants (id) on delete restrict,
  delta_qty integer not null check (delta_qty <> 0),
  balance_after integer not null check (balance_after >= 0),
  movement_type public.stock_movement_type not null,
  reason text not null check (length(trim(reason)) > 0),
  reference_note text,
  actor_user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);


-- =============================================================================
-- SECTION 13: COUPONS & PROMOTION RULES (Admin definition only; no live checkout)
-- =============================================================================
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text,
  discount_type public.discount_type not null,
  discount_value integer not null check (discount_value > 0),
  min_order_minor bigint not null default 0 check (min_order_minor >= 0),
  max_discount_minor bigint check (max_discount_minor is null or max_discount_minor >= 0),
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (code = upper(trim(code)) and code <> ''),
  check (discount_type <> 'percentage' or discount_value <= 100),
  check (ends_at is null or starts_at is null or ends_at >= starts_at)
);


-- =============================================================================
-- SECTION 14: ORDERS & IMMUTABLE SNAPSHOTS (No cascade deletes on order history)
-- =============================================================================
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  status public.order_status_type not null default 'pending_payment',
  payment_status public.payment_status_type not null default 'unpaid',
  currency_code text not null default 'INR',
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  gift_packaging_minor bigint not null default 0 check (gift_packaging_minor >= 0),
  tax_minor bigint not null default 0 check (tax_minor >= 0),
  shipping_minor bigint not null default 0 check (shipping_minor >= 0),
  total_minor bigint not null check (total_minor >= 0),
  coupon_code_snapshot text,
  gift_packaging_selected boolean not null default false,
  gift_message text,
  shipping_address_snapshot jsonb not null default '{}'::jsonb,
  billing_address_snapshot jsonb not null default '{}'::jsonb,
  tax_snapshot jsonb not null default '{}'::jsonb,
  placed_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  product_name_snapshot text not null,
  variant_label_snapshot text not null,
  sku_snapshot text not null,
  quantity integer not null check (quantity > 0),
  unit_price_minor bigint not null check (unit_price_minor >= 0),
  mrp_minor_snapshot bigint check (mrp_minor_snapshot is null or mrp_minor_snapshot >= 0),
  line_discount_minor bigint not null default 0 check (line_discount_minor >= 0),
  line_tax_minor bigint not null default 0 check (line_tax_minor >= 0),
  line_total_minor bigint not null check (line_total_minor >= 0),
  created_at timestamptz not null default timezone('utc', now())
);


-- =============================================================================
-- SECTION 15: ORDER STATUS HISTORY
-- =============================================================================
create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  from_status public.order_status_type,
  to_status public.order_status_type not null,
  note text,
  changed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);


-- =============================================================================
-- SECTION 16: PAYMENT RECORDS & DISABLED INVOICE PLACEHOLDERS
-- Note: Never store PAN, CVV, or payment gateway secret keys.
-- =============================================================================
create table if not exists public.payment_records (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  provider text not null default 'unconfigured',
  method text not null check (method in ('upi', 'card', 'netbanking', 'wallet', 'cod')),
  provider_reference text,
  amount_minor bigint not null check (amount_minor >= 0),
  currency_code text not null default 'INR',
  status public.payment_status_type not null default 'unpaid',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- Invoice issuance remains disabled pending GST & legal verification
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  invoice_number text not null unique,
  status text not null default 'draft_disabled' check (status in ('draft_disabled', 'void')),
  currency_code text not null default 'INR',
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  tax_minor bigint not null default 0 check (tax_minor >= 0),
  total_minor bigint not null check (total_minor >= 0),
  tax_breakdown_snapshot jsonb not null default '{}'::jsonb,
  legal_entity_snapshot jsonb not null default '{}'::jsonb,
  is_gst_compliant boolean not null default false check (is_gst_compliant = false),
  issued_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);


-- =============================================================================
-- SECTION 17: REVIEWS & MODERATION
-- =============================================================================
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  author_name text not null,
  rating smallint not null check (rating between 1 and 5),
  title text,
  body text not null,
  status public.review_status_type not null default 'pending',
  is_verified_purchase boolean not null default false,
  moderated_by uuid references auth.users (id) on delete set null,
  moderated_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);


-- =============================================================================
-- SECTION 18: HOMEPAGE CONTENT & BANNERS (Admin management only in Phase 1)
-- =============================================================================
create table if not exists public.content_blocks (
  id uuid primary key default gen_random_uuid(),
  section_key text not null unique,
  internal_title text not null,
  content_type text not null check (
    content_type in ('announcement', 'hero', 'story', 'banner', 'editorial', 'policy')
  ),
  heading text,
  body_text text,
  cta_label text,
  cta_url text,
  image_storage_path text,
  alt_text text,
  sort_order integer not null default 0,
  is_active boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (ends_at is null or starts_at is null or ends_at >= starts_at)
);


-- =============================================================================
-- SECTION 19: ADMIN NOTIFICATIONS & AUDIT / ACTIVITY LOGS
-- =============================================================================
create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  category text not null default 'system',
  severity text not null default 'info' check (severity in ('info', 'warning', 'error')),
  entity_type text,
  entity_id text,
  is_read boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users (id) on delete set null,
  actor_email text,
  action text not null,
  entity_type text not null,
  entity_id text,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now())
);


-- =============================================================================
-- SECTION 19B: NON-DESTRUCTIVE COLUMN RECONCILIATION FOR PRE-EXISTING TABLES
-- Safely adds any missing columns if an earlier schema already existed in
-- `public` (because CREATE TABLE IF NOT EXISTS skips existing tables).
-- Never drops tables or deletes existing data.
-- =============================================================================
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists preferred_language text not null default 'en';
alter table public.profiles add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.profiles add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.user_roles add column if not exists assigned_by uuid references auth.users (id) on delete set null;
alter table public.user_roles add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.user_roles add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.customer_addresses add column if not exists user_id uuid references auth.users (id) on delete cascade;
alter table public.customer_addresses add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.tax_configurations add column if not exists updated_at timestamptz not null default timezone('utc', now());
alter table public.shipping_settings add column if not exists updated_at timestamptz not null default timezone('utc', now());
alter table public.suppliers add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.store_settings add column if not exists id integer not null default 1;
with ranked_store_settings as (
  select ctid, row_number() over (partition by id order by ctid desc) as rn
  from public.store_settings
  where id = 1
)
delete from public.store_settings s
using ranked_store_settings r
where s.ctid = r.ctid and r.rn > 1;
create unique index if not exists uq_store_settings_id on public.store_settings (id);
alter table public.store_settings add column if not exists brand_name text not null default 'ROSÉVIA';
alter table public.store_settings add column if not exists website_name text not null default 'ROSÉVIA Perfumes';
alter table public.store_settings add column if not exists tagline text not null default 'Wear Your Signature.';
alter table public.store_settings add column if not exists logo_storage_path text;
alter table public.store_settings add column if not exists public_brand_bio text;
alter table public.store_settings add column if not exists support_email text;
alter table public.store_settings add column if not exists support_phone text;
alter table public.store_settings add column if not exists operating_region text not null default 'Karnataka, India';
alter table public.store_settings add column if not exists currency_code text not null default 'INR';
alter table public.store_settings add column if not exists currency_confirmed boolean not null default false;
alter table public.store_settings add column if not exists gst_enabled boolean not null default false;
alter table public.store_settings add column if not exists invoice_issuance_enabled boolean not null default false;
alter table public.store_settings add column if not exists shipping_configured boolean not null default false;
alter table public.store_settings add column if not exists payment_gateway_configured boolean not null default false;
alter table public.store_settings add column if not exists cod_enabled boolean not null default false;
alter table public.store_settings add column if not exists updated_by uuid references auth.users (id) on delete set null;
alter table public.store_settings add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.categories add column if not exists parent_id uuid references public.categories (id) on delete restrict;
alter table public.categories add column if not exists description text;
alter table public.categories add column if not exists image_storage_path text;
alter table public.categories add column if not exists sort_order integer not null default 0;
alter table public.categories add column if not exists is_active boolean not null default false;
alter table public.categories add column if not exists is_visible boolean not null default false;
alter table public.categories add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.categories add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.products add column if not exists category_id uuid references public.categories (id) on delete set null;
alter table public.products add column if not exists subtitle text;
alter table public.products add column if not exists description text;
alter table public.products add column if not exists fragrance_family text;
alter table public.products add column if not exists concentration text;
alter table public.products add column if not exists top_notes text;
alter table public.products add column if not exists heart_notes text;
alter table public.products add column if not exists base_notes text;
alter table public.products add column if not exists ingredients text;
alter table public.products add column if not exists usage_notes text;
alter table public.products add column if not exists seo_title text;
alter table public.products add column if not exists seo_description text;
alter table public.products add column if not exists status public.product_status_type not null default 'draft';
alter table public.products add column if not exists is_featured boolean not null default false;
alter table public.products add column if not exists created_by uuid references auth.users (id) on delete set null;
alter table public.products add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.products add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.product_variants add column if not exists product_id uuid references public.products (id) on delete cascade;
alter table public.product_variants add column if not exists barcode text;
alter table public.product_variants add column if not exists mrp_minor bigint;
alter table public.product_variants add column if not exists currency_code text not null default 'INR';
alter table public.product_variants add column if not exists is_active boolean not null default true;
alter table public.product_variants add column if not exists sort_order integer not null default 0;
alter table public.product_variants add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.product_variants add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.product_images add column if not exists product_id uuid references public.products (id) on delete cascade;
alter table public.product_images add column if not exists alt_text text not null default '';
alter table public.product_images add column if not exists is_primary boolean not null default false;
alter table public.product_images add column if not exists sort_order integer not null default 0;
alter table public.product_images add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.product_images add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.inventory_balances add column if not exists stock_on_hand integer not null default 0;
alter table public.inventory_balances add column if not exists low_stock_threshold integer not null default 5;
alter table public.inventory_balances add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.inventory_movements add column if not exists variant_id uuid references public.product_variants (id) on delete restrict;
alter table public.inventory_movements add column if not exists created_at timestamptz not null default timezone('utc', now());

alter table public.coupons add column if not exists code text;
alter table public.coupons add column if not exists is_active boolean not null default false;
alter table public.coupons add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.orders add column if not exists order_number text;
alter table public.orders add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.orders add column if not exists customer_name text;
alter table public.orders add column if not exists customer_email text;
alter table public.orders add column if not exists status public.order_status_type not null default 'pending_payment';
alter table public.orders add column if not exists payment_status public.payment_status_type not null default 'unpaid';
alter table public.orders add column if not exists placed_at timestamptz not null default timezone('utc', now());
alter table public.orders add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.order_items add column if not exists order_id uuid references public.orders (id) on delete restrict;
alter table public.order_status_history add column if not exists order_id uuid references public.orders (id) on delete restrict;
alter table public.order_status_history add column if not exists created_at timestamptz not null default timezone('utc', now());
alter table public.payment_records add column if not exists order_id uuid references public.orders (id) on delete restrict;
alter table public.payment_records add column if not exists status public.payment_status_type not null default 'unpaid';
alter table public.payment_records add column if not exists updated_at timestamptz not null default timezone('utc', now());
alter table public.invoices add column if not exists order_id uuid references public.orders (id) on delete restrict;
alter table public.invoices add column if not exists status text not null default 'draft_disabled';

alter table public.reviews add column if not exists product_id uuid references public.products (id) on delete cascade;
alter table public.reviews add column if not exists status public.review_status_type not null default 'pending';
alter table public.reviews add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.content_blocks add column if not exists sort_order integer not null default 0;
alter table public.content_blocks add column if not exists is_active boolean not null default false;
alter table public.content_blocks add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.admin_notifications add column if not exists is_read boolean not null default false;
alter table public.admin_notifications add column if not exists created_at timestamptz not null default timezone('utc', now());

alter table public.audit_logs add column if not exists entity_type text;
alter table public.audit_logs add column if not exists entity_id text;
alter table public.audit_logs add column if not exists created_at timestamptz not null default timezone('utc', now());


-- =============================================================================
-- SECTION 20: INDEXES & PARTIAL UNIQUENESS CONSTRAINTS
-- =============================================================================
create index if not exists idx_categories_parent_id on public.categories (parent_id);
create index if not exists idx_categories_active_sort on public.categories (is_active, sort_order) where is_active = true;

create index if not exists idx_products_category_id on public.products (category_id);
create index if not exists idx_products_status on public.products (status);
create index if not exists idx_products_status_created on public.products (status, created_at desc);

create index if not exists idx_variants_product_id on public.product_variants (product_id);
create index if not exists idx_product_images_product_id on public.product_images (product_id, sort_order);
create unique index if not exists idx_product_images_one_primary
  on public.product_images (product_id) where is_primary = true;

create index if not exists idx_inventory_movements_variant_created
  on public.inventory_movements (variant_id, created_at desc);

create index if not exists idx_orders_user_id on public.orders (user_id);
create index if not exists idx_orders_status_placed on public.orders (status, placed_at desc);
create index if not exists idx_order_items_order_id on public.order_items (order_id);
create index if not exists idx_order_history_order_id on public.order_status_history (order_id, created_at desc);
create index if not exists idx_payment_records_order_id on public.payment_records (order_id);
create index if not exists idx_invoices_order_id on public.invoices (order_id);

create index if not exists idx_reviews_product_status on public.reviews (product_id, status);
create index if not exists idx_coupons_active on public.coupons (code) where is_active = true;
create index if not exists idx_content_blocks_active on public.content_blocks (sort_order) where is_active = true;
create index if not exists idx_notifications_unread on public.admin_notifications (created_at desc) where is_read = false;
create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs (entity_type, entity_id);


-- =============================================================================
-- SECTION 21: DATABASE FUNCTIONS & TRIGGERS
-- =============================================================================

-- Prevent category hierarchy cycles
create or replace function public.check_category_hierarchy()
returns trigger
language plpgsql
as $$
declare
  cursor_id uuid;
  depth integer := 0;
begin
  if new.parent_id is null then
    return new;
  end if;
  cursor_id := new.parent_id;
  while cursor_id is not null loop
    if cursor_id = new.id then
      raise exception 'Category hierarchy cycle detected';
    end if;
    depth := depth + 1;
    if depth > 10 then
      raise exception 'Category hierarchy exceeds maximum depth of 10';
    end if;
    select parent_id into cursor_id from public.categories where id = cursor_id;
  end loop;
  return new;
end;
$$;

-- Automatically create a 0-stock inventory_balances row when a variant is created
create or replace function public.init_variant_inventory_balance()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.inventory_balances (variant_id, stock_on_hand)
  values (new.id, 0)
  on conflict (variant_id) do nothing;
  return new;
end;
$$;

-- Atomic, row-locked variant stock adjustment RPC (prevents concurrent lost updates & negative stock)
create or replace function public.adjust_variant_stock(
  p_variant_id uuid,
  p_delta_qty integer,
  p_movement_type public.stock_movement_type,
  p_reason text,
  p_reference_note text default null
)
returns public.inventory_balances
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_actor_email text;
  v_current integer;
  v_next integer;
  v_updated public.inventory_balances;
begin
  if not public.is_owner() then
    raise exception 'Permission denied: owner access required';
  end if;

  if p_delta_qty = 0 then
    raise exception 'delta_qty cannot be zero';
  end if;

  if trim(coalesce(p_reason, '')) = '' then
    raise exception 'A reason is required for every stock adjustment';
  end if;

  select stock_on_hand into v_current
  from public.inventory_balances
  where variant_id = p_variant_id
  for update;

  if not found then
    raise exception 'Inventory balance record not found for variant %', p_variant_id;
  end if;

  v_next := v_current + p_delta_qty;
  if v_next < 0 then
    raise exception 'Insufficient stock: current %, delta % would result in %', v_current, p_delta_qty, v_next;
  end if;

  update public.inventory_balances
  set stock_on_hand = v_next,
      updated_at = timezone('utc', now())
  where variant_id = p_variant_id
  returning * into v_updated;

  insert into public.inventory_movements (
    variant_id, delta_qty, balance_after, movement_type, reason, reference_note, actor_user_id
  ) values (
    p_variant_id, p_delta_qty, v_next, p_movement_type, trim(p_reason), nullif(trim(coalesce(p_reference_note, '')), ''), v_actor
  );

  select email into v_actor_email from public.profiles where id = v_actor;

  insert into public.audit_logs (
    actor_user_id, actor_email, action, entity_type, entity_id, summary, metadata
  ) values (
    v_actor,
    v_actor_email,
    'inventory.adjust',
    'product_variant',
    p_variant_id::text,
    format('Stock adjusted by %s (new balance: %s) — %s', p_delta_qty, v_next, trim(p_reason)),
    jsonb_build_object('delta_qty', p_delta_qty, 'balance_after', v_next, 'movement_type', p_movement_type)
  );

  return v_updated;
end;
$$;

-- Validated order status transition RPC
create or replace function public.transition_order_status(
  p_order_id uuid,
  p_to_status public.order_status_type,
  p_note text default null
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
  v_actor_email text;
  v_order public.orders;
  v_prev_status public.order_status_type;
  v_allowed boolean := false;
begin
  if not public.is_owner() then
    raise exception 'Permission denied: owner access required';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order % not found', p_order_id;
  end if;

  v_prev_status := v_order.status;

  if v_prev_status = p_to_status then
    return v_order;
  end if;

  v_allowed := case v_prev_status
    when 'pending_payment' then p_to_status in ('confirmed', 'cancelled')
    when 'confirmed' then p_to_status in ('processing', 'cancelled')
    when 'processing' then p_to_status in ('shipped', 'cancelled')
    when 'shipped' then p_to_status in ('delivered', 'return_requested')
    when 'delivered' then p_to_status in ('return_requested')
    when 'return_requested' then p_to_status in ('returned', 'delivered')
    when 'returned' then p_to_status in ('refunded')
    else false
  end;

  if not v_allowed then
    raise exception 'Invalid order status transition from % to %', v_prev_status, p_to_status;
  end if;

  update public.orders
  set status = p_to_status,
      updated_at = timezone('utc', now())
  where id = p_order_id
  returning * into v_order;

  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by)
  values (p_order_id, v_prev_status, p_to_status, nullif(trim(coalesce(p_note, '')), ''), v_actor);

  select email into v_actor_email from public.profiles where id = v_actor;

  insert into public.audit_logs (
    actor_user_id, actor_email, action, entity_type, entity_id, summary
  ) values (
    v_actor,
    v_actor_email,
    'order.status_change',
    'order',
    p_order_id::text,
    format('Order %s moved to %s', v_order.order_number, p_to_status)
  );

  return v_order;
end;
$$;

-- Atomically assign a single primary image per product
create or replace function public.set_primary_product_image(p_image_id uuid)
returns public.product_images
language plpgsql
security definer
set search_path = public
as $$
declare
  v_product_id uuid;
  v_updated public.product_images;
begin
  if not public.is_owner() then
    raise exception 'Permission denied: owner access required';
  end if;

  select product_id into v_product_id from public.product_images where id = p_image_id;
  if not found then
    raise exception 'Product image % not found', p_image_id;
  end if;

  update public.product_images
  set is_primary = false
  where product_id = v_product_id and is_primary = true and id <> p_image_id;

  update public.product_images
  set is_primary = true
  where id = p_image_id
  returning * into v_updated;

  return v_updated;
end;
$$;

-- Bind triggers safely (drop if exists + create)
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists trg_categories_cycle on public.categories;
create trigger trg_categories_cycle
  before insert or update of parent_id on public.categories
  for each row execute function public.check_category_hierarchy();

drop trigger if exists trg_variant_init_inventory on public.product_variants;
create trigger trg_variant_init_inventory
  after insert on public.product_variants
  for each row execute function public.init_variant_inventory_balance();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
drop trigger if exists trg_user_roles_updated_at on public.user_roles;
create trigger trg_user_roles_updated_at before update on public.user_roles for each row execute function public.set_updated_at();
drop trigger if exists trg_addresses_updated_at on public.customer_addresses;
create trigger trg_addresses_updated_at before update on public.customer_addresses for each row execute function public.set_updated_at();
drop trigger if exists trg_store_settings_updated_at on public.store_settings;
create trigger trg_store_settings_updated_at before update on public.store_settings for each row execute function public.set_updated_at();
drop trigger if exists trg_tax_config_updated_at on public.tax_configurations;
create trigger trg_tax_config_updated_at before update on public.tax_configurations for each row execute function public.set_updated_at();
drop trigger if exists trg_shipping_settings_updated_at on public.shipping_settings;
create trigger trg_shipping_settings_updated_at before update on public.shipping_settings for each row execute function public.set_updated_at();
drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at before update on public.categories for each row execute function public.set_updated_at();
drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at before update on public.products for each row execute function public.set_updated_at();
drop trigger if exists trg_variants_updated_at on public.product_variants;
create trigger trg_variants_updated_at before update on public.product_variants for each row execute function public.set_updated_at();
drop trigger if exists trg_product_images_updated_at on public.product_images;
create trigger trg_product_images_updated_at before update on public.product_images for each row execute function public.set_updated_at();
drop trigger if exists trg_suppliers_updated_at on public.suppliers;
create trigger trg_suppliers_updated_at before update on public.suppliers for each row execute function public.set_updated_at();
drop trigger if exists trg_coupons_updated_at on public.coupons;
create trigger trg_coupons_updated_at before update on public.coupons for each row execute function public.set_updated_at();
drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at before update on public.orders for each row execute function public.set_updated_at();
drop trigger if exists trg_payment_records_updated_at on public.payment_records;
create trigger trg_payment_records_updated_at before update on public.payment_records for each row execute function public.set_updated_at();
drop trigger if exists trg_reviews_updated_at on public.reviews;
create trigger trg_reviews_updated_at before update on public.reviews for each row execute function public.set_updated_at();
drop trigger if exists trg_content_blocks_updated_at on public.content_blocks;
create trigger trg_content_blocks_updated_at before update on public.content_blocks for each row execute function public.set_updated_at();


-- =============================================================================
-- SECTION 22: ROW LEVEL SECURITY (MANDATORY ON ALL EXPOSED TABLES)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.store_settings enable row level security;
alter table public.tax_configurations enable row level security;
alter table public.shipping_settings enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.suppliers enable row level security;
alter table public.inventory_balances enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payment_records enable row level security;
alter table public.invoices enable row level security;
alter table public.reviews enable row level security;
alter table public.content_blocks enable row level security;
alter table public.admin_notifications enable row level security;
alter table public.audit_logs enable row level security;


-- =============================================================================
-- SECTION 23: RLS POLICIES (DENY BY DEFAULT; OWNER-ONLY ADMIN ENFORCEMENT)
-- =============================================================================

-- Profiles: users read/update their own profile; owner can view all
drop policy if exists "profiles_select_own_or_owner" on public.profiles;
create policy "profiles_select_own_or_owner" on public.profiles
  for select using (auth.uid() = id or public.is_owner());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- User roles: users can read own role only; NO self-promotion; owner manages
drop policy if exists "user_roles_select_own_or_owner" on public.user_roles;
create policy "user_roles_select_own_or_owner" on public.user_roles
  for select using (auth.uid() = user_id or public.is_owner());

drop policy if exists "user_roles_owner_manage" on public.user_roles;
create policy "user_roles_owner_manage" on public.user_roles
  for all using (public.is_owner()) with check (public.is_owner());

-- Addresses: customer owns; owner can view
drop policy if exists "addresses_own_manage" on public.customer_addresses;
create policy "addresses_own_manage" on public.customer_addresses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "addresses_owner_select" on public.customer_addresses;
create policy "addresses_owner_select" on public.customer_addresses
  for select using (public.is_owner());

-- Settings, Tax, Shipping, Suppliers, Coupons, Notifications: strictly owner-only
drop policy if exists "store_settings_owner_all" on public.store_settings;
create policy "store_settings_owner_all" on public.store_settings
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists "tax_configurations_owner_all" on public.tax_configurations;
create policy "tax_configurations_owner_all" on public.tax_configurations
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists "shipping_settings_owner_all" on public.shipping_settings;
create policy "shipping_settings_owner_all" on public.shipping_settings
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists "suppliers_owner_all" on public.suppliers;
create policy "suppliers_owner_all" on public.suppliers
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists "coupons_owner_all" on public.coupons;
create policy "coupons_owner_all" on public.coupons
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists "admin_notifications_owner_all" on public.admin_notifications;
create policy "admin_notifications_owner_all" on public.admin_notifications
  for all using (public.is_owner()) with check (public.is_owner());

-- Catalogue: owner manages; active/visible read prepared for future storefront
drop policy if exists "categories_owner_all" on public.categories;
create policy "categories_owner_all" on public.categories
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists "categories_public_active" on public.categories;
create policy "categories_public_active" on public.categories
  for select using (is_active = true and is_visible = true);

drop policy if exists "products_owner_all" on public.products;
create policy "products_owner_all" on public.products
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists "products_public_active" on public.products;
create policy "products_public_active" on public.products
  for select using (status::text = 'active');

drop policy if exists "variants_owner_all" on public.product_variants;
create policy "variants_owner_all" on public.product_variants
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists "variants_public_active" on public.product_variants;
create policy "variants_public_active" on public.product_variants
  for select using (
    is_active = true and exists (
      select 1 from public.products p where p.id = product_id and p.status::text = 'active'
    )
  );

drop policy if exists "product_images_owner_all" on public.product_images;
create policy "product_images_owner_all" on public.product_images
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists "product_images_public_active" on public.product_images;
create policy "product_images_public_active" on public.product_images
  for select using (
    exists (select 1 from public.products p where p.id = product_id and p.status::text = 'active')
  );

-- Inventory: owner reads balances & movements; mutations go through adjust_variant_stock RPC
drop policy if exists "inventory_balances_owner_select" on public.inventory_balances;
create policy "inventory_balances_owner_select" on public.inventory_balances
  for select using (public.is_owner());

drop policy if exists "inventory_balances_owner_threshold" on public.inventory_balances;
create policy "inventory_balances_owner_threshold" on public.inventory_balances
  for update using (public.is_owner()) with check (public.is_owner());

drop policy if exists "inventory_movements_owner_select" on public.inventory_movements;
create policy "inventory_movements_owner_select" on public.inventory_movements
  for select using (public.is_owner());

-- Orders, Items, History, Payments, Invoices: owner read; mutations via RPC/trusted boundaries
drop policy if exists "orders_owner_select" on public.orders;
create policy "orders_owner_select" on public.orders
  for select using (public.is_owner() or auth.uid() = user_id);

drop policy if exists "order_items_owner_select" on public.order_items;
create policy "order_items_owner_select" on public.order_items
  for select using (
    public.is_owner() or exists (
      select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()
    )
  );

drop policy if exists "order_history_owner_select" on public.order_status_history;
create policy "order_history_owner_select" on public.order_status_history
  for select using (
    public.is_owner() or exists (
      select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()
    )
  );

drop policy if exists "payment_records_owner_select" on public.payment_records;
create policy "payment_records_owner_select" on public.payment_records
  for select using (public.is_owner());

drop policy if exists "invoices_owner_select" on public.invoices;
create policy "invoices_owner_select" on public.invoices
  for select using (public.is_owner());

-- Reviews: owner moderates; approved reviews readable publicly
drop policy if exists "reviews_owner_all" on public.reviews;
create policy "reviews_owner_all" on public.reviews
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists "reviews_public_approved" on public.reviews;
create policy "reviews_public_approved" on public.reviews
  for select using (status::text = 'approved');

-- Content blocks: owner manages; active blocks readable
drop policy if exists "content_blocks_owner_all" on public.content_blocks;
create policy "content_blocks_owner_all" on public.content_blocks
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists "content_blocks_public_active" on public.content_blocks;
create policy "content_blocks_public_active" on public.content_blocks
  for select using (is_active = true);

-- Audit logs: append-only for owner; never updated or deleted via API
drop policy if exists "audit_logs_owner_select" on public.audit_logs;
create policy "audit_logs_owner_select" on public.audit_logs
  for select using (public.is_owner());

drop policy if exists "audit_logs_owner_insert" on public.audit_logs;
create policy "audit_logs_owner_insert" on public.audit_logs
  for insert with check (public.is_owner());


-- =============================================================================
-- SECTION 24: STORAGE BUCKETS & OBJECT POLICIES
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-media', 'product-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('brand-media', 'brand-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml'])
on conflict (id) do nothing;

drop policy if exists "product_media_public_read" on storage.objects;
create policy "product_media_public_read"
  on storage.objects for select
  using (bucket_id in ('product-media', 'brand-media'));

drop policy if exists "product_media_owner_insert" on storage.objects;
create policy "product_media_owner_insert"
  on storage.objects for insert
  with check (bucket_id in ('product-media', 'brand-media') and public.is_owner());

drop policy if exists "product_media_owner_update" on storage.objects;
create policy "product_media_owner_update"
  on storage.objects for update
  using (bucket_id in ('product-media', 'brand-media') and public.is_owner())
  with check (bucket_id in ('product-media', 'brand-media') and public.is_owner());

drop policy if exists "product_media_owner_delete" on storage.objects;
create policy "product_media_owner_delete"
  on storage.objects for delete
  using (bucket_id in ('product-media', 'brand-media') and public.is_owner());


-- =============================================================================
-- SECTION 25: MINIMAL SAFE SINGLETON CONFIGURATION SEED
-- (NO fake products, NO fake prices, NO fake stock, NO fake orders, NO GSTIN)
-- =============================================================================
insert into public.store_settings (
  id, brand_name, website_name, tagline, operating_region, currency_code, currency_confirmed,
  gst_enabled, invoice_issuance_enabled, shipping_configured, payment_gateway_configured, cod_enabled
)
select
  1, 'ROSÉVIA', 'ROSÉVIA Perfumes', 'Wear Your Signature.', 'Karnataka, India', 'INR', false,
  false, false, false, false, false
where not exists (select 1 from public.store_settings where id = 1);


-- =============================================================================
-- SECTION 26: VERIFICATION QUERIES (RUN AFTER EXECUTION IN SQL EDITOR)
-- =============================================================================
-- 1. Confirm all tables exist and have RLS enabled:
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- 2. Confirm RLS policies exist:
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 3. Confirm custom functions exist:
select routine_name
from information_schema.routines
where routine_schema = 'public'
order by routine_name;

-- 4. Confirm storage buckets exist:
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id in ('product-media', 'brand-media');

-- 5. Confirm singleton store_settings row exists:
select id, brand_name, tagline, currency_code, currency_confirmed, gst_enabled
from public.store_settings;


-- =============================================================================
-- SECTION 27: MANUAL OWNER PROVISIONING & DASHBOARD CHECKLIST
-- =============================================================================
-- After creating your owner account in Supabase Dashboard -> Authentication -> Users,
-- copy that user's UUID and run (replacing YOUR-OWNER-USER-UUID):
--
--   update public.user_roles
--   set role = 'owner'
--   where user_id = 'YOUR-OWNER-USER-UUID';
--
-- If no user_roles row exists yet for that UUID:
--
--   insert into public.user_roles (user_id, role)
--   values ('YOUR-OWNER-USER-UUID', 'owner')
--   on conflict (user_id) do update set role = 'owner';
-- =============================================================================


-- =============================================================================
-- SECTION 28: PHASE 2 CUSTOMER STOREFRONT ADDITIONS (IDEMPOTENT DELTA)
-- Run this section in Supabase Dashboard -> SQL Editor on top of the verified
-- Phase 1 database. Never weakens existing owner/admin RLS policies.
-- =============================================================================

-- 28.1 Customer Wishlists
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.wishlist_items (
  wishlist_id uuid not null references public.wishlists (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (wishlist_id, product_id)
);

-- 28.2 Customer Carts (Authenticated persistence; guest carts live in localStorage and merge on sign-in)
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  quantity integer not null check (quantity > 0 and quantity <= 20),
  gift_wrap boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  unique (cart_id, variant_id)
);

create index if not exists idx_wishlist_items_product on public.wishlist_items (product_id);
create index if not exists idx_cart_items_cart on public.cart_items (cart_id);

drop trigger if exists trg_wishlists_updated_at on public.wishlists;
create trigger trg_wishlists_updated_at before update on public.wishlists for each row execute function public.set_updated_at();
drop trigger if exists trg_carts_updated_at on public.carts;
create trigger trg_carts_updated_at before update on public.carts for each row execute function public.set_updated_at();
drop trigger if exists trg_cart_items_updated_at on public.cart_items;
create trigger trg_cart_items_updated_at before update on public.cart_items for each row execute function public.set_updated_at();

alter table public.wishlists enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;

drop policy if exists "wishlists_own_all" on public.wishlists;
create policy "wishlists_own_all" on public.wishlists
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "wishlist_items_own_all" on public.wishlist_items;
create policy "wishlist_items_own_all" on public.wishlist_items
  for all
  using (exists (select 1 from public.wishlists w where w.id = wishlist_id and w.user_id = auth.uid()))
  with check (exists (select 1 from public.wishlists w where w.id = wishlist_id and w.user_id = auth.uid()));

drop policy if exists "carts_own_all" on public.carts;
create policy "carts_own_all" on public.carts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "cart_items_own_all" on public.cart_items;
create policy "cart_items_own_all" on public.cart_items
  for all
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));

-- 28.3 Review submission link (verified purchase check server-side)
alter table public.reviews add column if not exists order_id uuid references public.orders (id) on delete set null;

create or replace function public.submit_customer_review(
  p_product_id uuid,
  p_rating smallint,
  p_title text,
  p_body text
)
returns public.reviews
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_author text;
  v_order_id uuid;
  v_inserted public.reviews;
begin
  if v_uid is null then
    raise exception 'Authentication required to submit a review';
  end if;

  if p_rating < 1 or p_rating > 5 then
    raise exception 'Rating must be between 1 and 5';
  end if;

  if length(trim(coalesce(p_body, ''))) < 10 then
    raise exception 'Review body must be at least 10 characters';
  end if;

  if not exists (
    select 1 from public.products p where p.id = p_product_id and p.status::text = 'active'
  ) then
    raise exception 'Product is not available for reviews';
  end if;

  select coalesce(nullif(trim(full_name), ''), split_part(email, '@', 1), 'Customer')
  into v_author
  from public.profiles
  where id = v_uid;

  select o.id into v_order_id
  from public.orders o
  join public.order_items oi on oi.order_id = o.id
  where o.user_id = v_uid
    and o.status::text = 'delivered'
    and oi.product_id = p_product_id
  order by o.placed_at desc
  limit 1;

  insert into public.reviews (
    product_id, user_id, order_id, author_name, rating, title, body, status, is_verified_purchase
  ) values (
    p_product_id,
    v_uid,
    v_order_id,
    coalesce(v_author, 'Customer'),
    p_rating,
    nullif(trim(coalesce(p_title, '')), ''),
    trim(p_body),
    'pending',
    v_order_id is not null
  )
  returning * into v_inserted;

  return v_inserted;
end;
$$;

-- 28.4 Safe public storefront RPCs (no exposure of admin secrets, thresholds, or warehouse counts)
create or replace function public.get_public_store_profile()
returns table (
  brand_name text,
  website_name text,
  tagline text,
  logo_storage_path text,
  public_brand_bio text,
  support_email text,
  support_phone text,
  operating_region text,
  currency_code text,
  currency_confirmed boolean,
  gst_enabled boolean,
  shipping_configured boolean,
  payment_gateway_configured boolean,
  cod_enabled boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.brand_name,
    s.website_name,
    s.tagline,
    s.logo_storage_path,
    s.public_brand_bio,
    s.support_email,
    s.support_phone,
    s.operating_region,
    s.currency_code,
    s.currency_confirmed,
    s.gst_enabled,
    s.shipping_configured,
    s.payment_gateway_configured,
    s.cod_enabled
  from public.store_settings s
  where s.id = 1;
$$;

create or replace function public.get_public_variant_availability(p_product_id uuid default null)
returns table (
  variant_id uuid,
  product_id uuid,
  in_stock boolean,
  stock_state text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    pv.id as variant_id,
    pv.product_id,
    coalesce(ib.stock_on_hand, 0) > 0 as in_stock,
    case
      when coalesce(ib.stock_on_hand, 0) <= 0 then 'out_of_stock'
      when ib.stock_on_hand <= ib.low_stock_threshold then 'low_stock'
      else 'in_stock'
    end as stock_state
  from public.product_variants pv
  join public.products p on p.id = pv.product_id
  left join public.inventory_balances ib on ib.variant_id = pv.id
  where p.status::text = 'active'
    and pv.is_active = true
    and (p_product_id is null or pv.product_id = p_product_id);
$$;

create or replace function public.validate_coupon_for_cart(
  p_code text,
  p_subtotal_minor bigint
)
returns table (
  valid boolean,
  code text,
  discount_type text,
  discount_value integer,
  discount_minor bigint,
  message text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_norm text := upper(trim(coalesce(p_code, '')));
  v_coupon public.coupons;
  v_now timestamptz := timezone('utc', now());
  v_discount bigint := 0;
begin
  if v_norm = '' then
    return query select false, ''::text, null::text, null::integer, 0::bigint, 'Enter a coupon code.'::text;
    return;
  end if;

  select * into v_coupon from public.coupons c where c.code = v_norm;
  if not found or not v_coupon.is_active then
    return query select false, v_norm, null::text, null::integer, 0::bigint, 'Coupon code is not active or does not exist.'::text;
    return;
  end if;

  if v_coupon.starts_at is not null and v_now < v_coupon.starts_at then
    return query select false, v_norm, null::text, null::integer, 0::bigint, 'Coupon is not active yet.'::text;
    return;
  end if;

  if v_coupon.ends_at is not null and v_now > v_coupon.ends_at then
    return query select false, v_norm, null::text, null::integer, 0::bigint, 'Coupon has expired.'::text;
    return;
  end if;

  if v_coupon.usage_limit is not null and v_coupon.used_count >= v_coupon.usage_limit then
    return query select false, v_norm, null::text, null::integer, 0::bigint, 'Coupon usage limit has been reached.'::text;
    return;
  end if;

  if coalesce(p_subtotal_minor, 0) < v_coupon.min_order_minor then
    return query select false, v_norm, null::text, null::integer, 0::bigint, 'Order subtotal does not meet the minimum requirement for this coupon.'::text;
    return;
  end if;

  if v_coupon.discount_type::text = 'percentage' then
    v_discount := (coalesce(p_subtotal_minor, 0) * v_coupon.discount_value) / 100;
    if v_coupon.max_discount_minor is not null and v_discount > v_coupon.max_discount_minor then
      v_discount := v_coupon.max_discount_minor;
    end if;
  else
    v_discount := least(coalesce(p_subtotal_minor, 0), v_coupon.discount_value::bigint);
  end if;

  return query select
    true,
    v_coupon.code,
    v_coupon.discount_type::text,
    v_coupon.discount_value,
    greatest(0::bigint, v_discount),
    'Coupon validated.'::text;
end;
$$;

grant execute on function public.get_public_store_profile() to anon, authenticated;
grant execute on function public.get_public_variant_availability(uuid) to anon, authenticated;
grant execute on function public.validate_coupon_for_cart(text, bigint) to anon, authenticated;
grant execute on function public.submit_customer_review(uuid, smallint, text, text) to authenticated;

-- 28.5 Phase 2 Verification Queries
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('wishlists', 'wishlist_items', 'carts', 'cart_items')
order by tablename;

select routine_name
from information_schema.routines
where routine_schema = 'public'
  and routine_name in (
    'get_public_store_profile',
    'get_public_variant_availability',
    'validate_coupon_for_cart',
    'submit_customer_review'
  )
order by routine_name;
-- =============================================================================

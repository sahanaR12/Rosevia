-- =============================================================================
-- ROSÉVIA Perfumes — Phase 8 Migration
-- Razorpay Payments, Webhooks, Refunds, Configurable GST/Tax, Invoices,
-- Manual/Configurable Shipping & Notification Outbox
-- =============================================================================
-- IMPORTANT: Review carefully and execute manually in Supabase SQL Editor or
-- via your approved migration workflow. Never run blindly on production.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Ensure / Extend Payment Status Enum
-- -----------------------------------------------------------------------------
do $$ begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public' and t.typname = 'payment_status_type'
  ) then
    create type public.payment_status_type as enum (
      'unpaid',
      'pending',
      'authorized',
      'paid',
      'failed',
      'refunded',
      'partially_refunded',
      'cancelled',
      'expired',
      'refund_pending'
    );
  else
    alter type public.payment_status_type add value if not exists 'cancelled';
    alter type public.payment_status_type add value if not exists 'expired';
    alter type public.payment_status_type add value if not exists 'refund_pending';
  end if;
exception when duplicate_object then null;
end $$;

-- -----------------------------------------------------------------------------
-- 2. Store, Tax & Shipping Settings Extensions (Remain Disabled by Default)
-- -----------------------------------------------------------------------------
alter table public.store_settings
  add column if not exists razorpay_mode text not null default 'test'
    check (razorpay_mode in ('test', 'live')),
  add column if not exists invoice_prefix text not null default 'RSV',
  add column if not exists invoice_next_seq integer not null default 1 check (invoice_next_seq >= 1),
  add column if not exists guest_checkout_enabled boolean not null default false,
  add column if not exists email_notifications_enabled boolean not null default false;

-- Replace Phase 1 hardcoded is_enabled = false check on tax_configurations with
-- a guard requiring explicit regime & GSTIN/state when GST is enabled.
do $$
declare
  v_con text;
begin
  select c.conname into v_con
  from pg_constraint c
  join pg_class t on t.oid = c.conrelid
  join pg_namespace n on n.oid = t.relnamespace
  where n.nspname = 'public'
    and t.relname = 'tax_configurations'
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) ilike '%is_enabled%';
  if v_con is not null then
    execute format('alter table public.tax_configurations drop constraint %I', v_con);
  end if;
end $$;

alter table public.tax_configurations
  add column if not exists tax_regime text not null default 'unconfigured',
  add column if not exists is_gst_registered boolean,
  add column if not exists gstin text,
  add column if not exists legal_business_name text,
  add column if not exists legal_address text,
  add column if not exists registration_state text,
  add column if not exists hsn_code text,
  add column if not exists default_rate_bps integer,
  add column if not exists is_enabled boolean not null default false,
  add column if not exists pricing_mode text not null default 'exclusive'
    check (pricing_mode in ('inclusive', 'exclusive')),
  add column if not exists shipping_taxable boolean not null default false;

alter table public.tax_configurations
  drop constraint if exists chk_tax_config_activation,
  add constraint chk_tax_config_activation check (
    not is_enabled
    or (
      tax_regime <> 'unconfigured'
      and (
        coalesce(is_gst_registered, false) = false
        or (nullif(trim(coalesce(gstin, '')), '') is not null and nullif(trim(coalesce(registration_state, '')), '') is not null)
      )
    )
  );

-- Replace Phase 1 hardcoded is_enabled = false check on shipping_settings with
-- a guard requiring an explicit fulfilment mode when enabled.
do $$
declare
  v_con text;
begin
  select c.conname into v_con
  from pg_constraint c
  join pg_class t on t.oid = c.conrelid
  join pg_namespace n on n.oid = t.relnamespace
  where n.nspname = 'public'
    and t.relname = 'shipping_settings'
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) ilike '%is_enabled%';
  if v_con is not null then
    execute format('alter table public.shipping_settings drop constraint %I', v_con);
  end if;
end $$;

alter table public.shipping_settings
  add column if not exists fulfilment_mode text not null default 'unconfigured',
  add column if not exists provider_name text,
  add column if not exists origin_region text not null default 'Karnataka, India',
  add column if not exists serviceable_regions text[] not null default array['Karnataka']::text[],
  add column if not exists flat_rate_minor bigint,
  add column if not exists free_shipping_threshold_minor bigint,
  add column if not exists cod_allowed boolean not null default false,
  add column if not exists is_enabled boolean not null default false,
  add column if not exists cod_fee_minor bigint not null default 0 check (cod_fee_minor >= 0),
  add column if not exists serviceable_pincodes text[] not null default '{}'::text[];

alter table public.shipping_settings
  drop constraint if exists chk_shipping_activation,
  add constraint chk_shipping_activation check (
    not is_enabled or fulfilment_mode <> 'unconfigured'
  );

-- Optional per-variant HSN & tax rate override (owner/accountant configured only)
alter table public.product_variants
  add column if not exists hsn_code text,
  add column if not exists tax_rate_bps integer check (tax_rate_bps is null or (tax_rate_bps >= 0 and tax_rate_bps <= 2800));

-- -----------------------------------------------------------------------------
-- 3. Orders & Payment Records Extensions
-- -----------------------------------------------------------------------------
alter table public.orders
  add column if not exists guest_access_token_hash text,
  add column if not exists shipping_method_snapshot jsonb not null default '{}'::jsonb,
  add column if not exists payment_method_snapshot text,
  add column if not exists paid_at timestamptz,
  add column if not exists expires_at timestamptz;

alter table public.payment_records
  add column if not exists user_id uuid references auth.users (id) on delete set null,
  add column if not exists attempt_number integer not null default 1 check (attempt_number >= 1),
  add column if not exists razorpay_order_id text,
  add column if not exists razorpay_payment_id text,
  add column if not exists failure_code text,
  add column if not exists failure_description text,
  add column if not exists captured_at timestamptz;

create unique index if not exists uq_payment_records_razorpay_order_id
  on public.payment_records (razorpay_order_id)
  where razorpay_order_id is not null;

create unique index if not exists uq_payment_records_razorpay_payment_id
  on public.payment_records (razorpay_payment_id)
  where razorpay_payment_id is not null;

create index if not exists idx_payment_records_order_id
  on public.payment_records (order_id, created_at desc);

-- Allow authenticated customers to read their own payment records (never secrets)
drop policy if exists "payment_records_owner_select" on public.payment_records;
create policy "payment_records_owner_or_customer_select" on public.payment_records
  for select using (
    public.is_owner()
    or auth.uid() = user_id
    or exists (
      select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- 4. Webhook Events (Signature-Verified & Idempotent)
-- -----------------------------------------------------------------------------
create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'razorpay',
  provider_event_id text,
  dedup_key text not null unique,
  event_type text not null,
  signature_valid boolean not null default false,
  processing_status text not null default 'received'
    check (processing_status in ('received', 'processed', 'ignored', 'failed')),
  payload_summary jsonb not null default '{}'::jsonb,
  error_message text,
  received_at timestamptz not null default timezone('utc', now()),
  processed_at timestamptz
);

alter table public.webhook_events
  add column if not exists provider text not null default 'razorpay',
  add column if not exists provider_event_id text,
  add column if not exists dedup_key text,
  add column if not exists event_type text,
  add column if not exists signature_valid boolean not null default false,
  add column if not exists processing_status text not null default 'received',
  add column if not exists payload_summary jsonb not null default '{}'::jsonb,
  add column if not exists error_message text,
  add column if not exists received_at timestamptz not null default timezone('utc', now()),
  add column if not exists processed_at timestamptz;

create unique index if not exists uq_webhook_events_provider_event_id
  on public.webhook_events (provider, provider_event_id)
  where provider_event_id is not null;

create unique index if not exists uq_webhook_events_dedup_key
  on public.webhook_events (dedup_key)
  where dedup_key is not null;

create index if not exists idx_webhook_events_received
  on public.webhook_events (received_at desc);

alter table public.webhook_events enable row level security;

drop policy if exists "webhook_events_owner_select" on public.webhook_events;
create policy "webhook_events_owner_select" on public.webhook_events
  for select using (public.is_owner());

-- -----------------------------------------------------------------------------
-- 5. Refunds Table (Bounded & Reconciled)
-- -----------------------------------------------------------------------------
create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  payment_record_id uuid not null references public.payment_records (id) on delete restrict,
  razorpay_refund_id text unique,
  amount_minor bigint not null check (amount_minor > 0),
  currency_code text not null default 'INR',
  reason text,
  status text not null default 'pending' check (status in ('pending', 'processed', 'failed')),
  initiated_by uuid references auth.users (id) on delete set null,
  provider_response jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  processed_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_refunds_order_id on public.refunds (order_id, created_at desc);

drop trigger if exists trg_refunds_updated_at on public.refunds;
create trigger trg_refunds_updated_at
  before update on public.refunds
  for each row execute function public.set_updated_at();

alter table public.refunds enable row level security;

drop policy if exists "refunds_owner_or_customer_select" on public.refunds;
create policy "refunds_owner_or_customer_select" on public.refunds
  for select using (
    public.is_owner()
    or exists (
      select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- 6. Invoices Extensions & Private Storage Bucket
-- -----------------------------------------------------------------------------
do $$
declare
  v_con record;
begin
  for v_con in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'invoices'
      and c.contype = 'c'
      and (pg_get_constraintdef(c.oid) ilike '%draft_disabled%' or pg_get_constraintdef(c.oid) ilike '%is_gst_compliant%')
  loop
    execute format('alter table public.invoices drop constraint %I', v_con.conname);
  end loop;
end $$;

alter table public.invoices
  add column if not exists status text not null default 'draft_disabled',
  add column if not exists is_gst_compliant boolean not null default false,
  add column if not exists user_id uuid references auth.users (id) on delete set null,
  add column if not exists is_non_statutory boolean not null default true,
  add column if not exists shipping_minor bigint not null default 0 check (shipping_minor >= 0),
  add column if not exists storage_path text,
  add column if not exists line_items_snapshot jsonb not null default '[]'::jsonb,
  add column if not exists credit_note_for_invoice_id uuid references public.invoices (id) on delete restrict;

alter table public.invoices
  drop constraint if exists chk_invoices_status,
  add constraint chk_invoices_status check (
    status in ('draft_disabled', 'issued_non_statutory', 'issued_gst', 'credit_note', 'void')
  );

alter table public.invoices
  drop constraint if exists chk_invoices_gst_truth,
  add constraint chk_invoices_gst_truth check (
    not is_gst_compliant or (not is_non_statutory and status in ('issued_gst', 'credit_note'))
  );

drop policy if exists "invoices_owner_select" on public.invoices;
create policy "invoices_owner_or_customer_select" on public.invoices
  for select using (
    public.is_owner()
    or auth.uid() = user_id
    or exists (
      select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()
    )
  );

-- Private invoices bucket (never public; access only via signed URLs)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('invoices', 'invoices', false, 5242880, array['application/pdf', 'text/html'])
on conflict (id) do nothing;

drop policy if exists "invoices_storage_owner_read" on storage.objects;
create policy "invoices_storage_owner_read"
  on storage.objects for select
  using (bucket_id = 'invoices' and public.is_owner());

-- -----------------------------------------------------------------------------
-- 7. Shipments & Tracking Events (Manual / Configurable)
-- -----------------------------------------------------------------------------
create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  carrier_name text,
  tracking_number text,
  tracking_url text,
  status text not null default 'pending'
    check (status in ('pending', 'packed', 'dispatched', 'in_transit', 'delivered', 'returned')),
  notes text,
  dispatched_at timestamptz,
  delivered_at timestamptz,
  updated_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.shipment_events (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments (id) on delete cascade,
  status text not null,
  location text,
  description text,
  event_at timestamptz not null default timezone('utc', now()),
  created_by uuid references auth.users (id) on delete set null
);

alter table public.shipments
  add column if not exists order_id uuid references public.orders (id) on delete restrict,
  add column if not exists status text not null default 'pending';

alter table public.shipment_events
  add column if not exists shipment_id uuid references public.shipments (id) on delete cascade,
  add column if not exists event_at timestamptz not null default timezone('utc', now());

create index if not exists idx_shipments_order_id on public.shipments (order_id);
create index if not exists idx_shipment_events_shipment_id on public.shipment_events (shipment_id, event_at desc);

drop trigger if exists trg_shipments_updated_at on public.shipments;
create trigger trg_shipments_updated_at
  before update on public.shipments
  for each row execute function public.set_updated_at();

alter table public.shipments enable row level security;
alter table public.shipment_events enable row level security;

drop policy if exists "shipments_owner_all" on public.shipments;
create policy "shipments_owner_all" on public.shipments
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists "shipments_customer_select" on public.shipments;
create policy "shipments_customer_select" on public.shipments
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

drop policy if exists "shipment_events_owner_all" on public.shipment_events;
create policy "shipment_events_owner_all" on public.shipment_events
  for all using (public.is_owner()) with check (public.is_owner());

drop policy if exists "shipment_events_customer_select" on public.shipment_events;
create policy "shipment_events_customer_select" on public.shipment_events
  for select using (
    exists (
      select 1
      from public.shipments s
      join public.orders o on o.id = s.order_id
      where s.id = shipment_id and o.user_id = auth.uid()
    )
  );

-- -----------------------------------------------------------------------------
-- 8. Idempotent Notification Outbox
-- -----------------------------------------------------------------------------
create table if not exists public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique,
  order_id uuid references public.orders (id) on delete set null,
  recipient_email text not null,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'skipped')),
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default timezone('utc', now()),
  sent_at timestamptz
);

alter table public.notification_outbox enable row level security;

drop policy if exists "notification_outbox_owner_select" on public.notification_outbox;
create policy "notification_outbox_owner_select" on public.notification_outbox
  for select using (public.is_owner());

-- -----------------------------------------------------------------------------
-- 9. Atomic Helper RPCs (Service Role / Owner Bounded)
-- -----------------------------------------------------------------------------
create or replace function public.next_invoice_number()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prefix text;
  v_seq integer;
begin
  update public.store_settings
  set invoice_next_seq = invoice_next_seq + 1,
      updated_at = timezone('utc', now())
  where id = 1
  returning invoice_prefix, invoice_next_seq - 1 into v_prefix, v_seq;

  return format('%s-%s-%s', coalesce(nullif(trim(v_prefix), ''), 'RSV'), to_char(timezone('utc', now()), 'YYYY'), lpad(v_seq::text, 6, '0'));
end;
$$;

-- Update public store profile RPC to include guest_checkout_enabled & razorpay_mode
drop function if exists public.get_public_store_profile();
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
  cod_enabled boolean,
  guest_checkout_enabled boolean,
  razorpay_mode text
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
    s.cod_enabled,
    s.guest_checkout_enabled,
    s.razorpay_mode
  from public.store_settings s
  where s.id = 1;
$$;

grant execute on function public.get_public_store_profile() to anon, authenticated;

-- Atomic server-side payment capture & order confirmation (called by Edge Functions)
create or replace function public.record_verified_razorpay_payment(
  p_order_id uuid,
  p_razorpay_order_id text,
  p_razorpay_payment_id text,
  p_method text,
  p_amount_minor bigint,
  p_currency_code text,
  p_metadata jsonb default '{}'::jsonb
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders;
  v_payment public.payment_records;
  v_method text := case
    when p_method in ('upi', 'card', 'netbanking', 'wallet', 'cod') then p_method
    else 'upi'
  end;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order % not found', p_order_id;
  end if;

  if v_order.total_minor <> p_amount_minor or upper(v_order.currency_code) <> upper(p_currency_code) then
    raise exception 'Amount or currency mismatch for order %', p_order_id;
  end if;

  -- Idempotent return if already paid with this payment id
  if v_order.payment_status = 'paid' then
    return v_order;
  end if;

  select * into v_payment
  from public.payment_records
  where order_id = p_order_id and razorpay_order_id = p_razorpay_order_id
  for update;

  if not found then
    raise exception 'Payment attempt for Razorpay order % not found', p_razorpay_order_id;
  end if;

  update public.payment_records
  set razorpay_payment_id = p_razorpay_payment_id,
      provider_reference = p_razorpay_payment_id,
      method = v_method,
      status = 'paid',
      captured_at = timezone('utc', now()),
      metadata = coalesce(metadata, '{}'::jsonb) || coalesce(p_metadata, '{}'::jsonb),
      updated_at = timezone('utc', now())
  where id = v_payment.id;

  update public.orders
  set payment_status = 'paid',
      payment_method_snapshot = v_method,
      paid_at = timezone('utc', now()),
      status = case when status = 'pending_payment' then 'confirmed' else status end,
      updated_at = timezone('utc', now())
  where id = p_order_id
  returning * into v_order;

  if v_order.status = 'confirmed' then
    insert into public.order_status_history (order_id, from_status, to_status, note)
    values (p_order_id, 'pending_payment', 'confirmed', 'Razorpay payment verified and captured.');
  end if;

  insert into public.audit_logs (action, entity_type, entity_id, summary)
  values (
    'payment.captured',
    'order',
    p_order_id::text,
    format('Razorpay payment %s captured for order %s', p_razorpay_payment_id, v_order.order_number)
  );

  return v_order;
end;
$$;

revoke all on function public.next_invoice_number() from public, anon, authenticated;
revoke all on function public.record_verified_razorpay_payment(uuid, text, text, text, bigint, text, jsonb) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 10. Verification Queries (Run after applying migration)
-- -----------------------------------------------------------------------------
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('payment_records', 'webhook_events', 'refunds', 'invoices', 'shipments', 'shipment_events', 'notification_outbox')
order by tablename;

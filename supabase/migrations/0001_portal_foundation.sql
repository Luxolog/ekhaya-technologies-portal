-- Dedicated Ekhaya Technologies owner portal database only.
-- Apply only to a newly provisioned portal Supabase project.
-- Never apply to Ekhaya Hub or Price Checker databases.

create extension if not exists pgcrypto;

create table if not exists public.portal_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'pending' check (role in ('owner', 'support', 'pending')),
  status text not null default 'pending' check (status in ('active', 'disabled', 'pending')),
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.portal_audit_events (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_type text,
  target_ref text,
  outcome text not null default 'success' check (outcome in ('success', 'denied', 'failure')),
  request_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.portal_integrations (
  id uuid primary key default gen_random_uuid(),
  product_key text not null unique check (product_key in ('ekhaya_hub', 'price_checker')),
  display_name text not null,
  status text not null default 'not_configured' check (status in ('not_configured', 'connected', 'degraded', 'disabled')),
  last_success_at timestamptz,
  last_error_at timestamptz,
  last_error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.portal_account_links (
  id uuid primary key default gen_random_uuid(),
  portal_user_id uuid not null references auth.users(id) on delete cascade,
  product_key text not null check (product_key in ('ekhaya_hub', 'price_checker')),
  external_subject_ref text not null,
  status text not null default 'pending' check (status in ('pending', 'active', 'revoked')),
  proof_verified_at timestamptz,
  linked_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (product_key, external_subject_ref)
);

alter table public.portal_profiles enable row level security;
alter table public.portal_audit_events enable row level security;
alter table public.portal_integrations enable row level security;
alter table public.portal_account_links enable row level security;

-- A user can read their own portal profile. Profile role/status writes are service/admin controlled.
create policy "read own portal profile"
on public.portal_profiles for select
to authenticated
using (user_id = auth.uid());

-- No browser policies for audit events, integration records or account-link records.
-- Server routes must authorize the portal owner and write audit events using a
-- portal-only server credential. Never expose that credential to the browser.

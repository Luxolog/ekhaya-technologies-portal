-- Owner Portal foundation for the existing ekhaya-commerce-platform Supabase project.
-- Apply only to project itxxnhcjjiynrmivexcb after testing.
-- This migration creates an isolated schema and does not alter Price Checker tables.

create extension if not exists pgcrypto;
create schema if not exists owner_portal;

revoke all on schema owner_portal from public, anon, authenticated;
grant usage on schema owner_portal to authenticated, service_role;

create table if not exists owner_portal.portal_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'pending' check (role in ('owner', 'support', 'pending')),
  status text not null default 'pending' check (status in ('active', 'disabled', 'pending')),
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists owner_portal.portal_audit_events (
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

create table if not exists owner_portal.portal_integrations (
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

create table if not exists owner_portal.portal_account_links (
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

alter table owner_portal.portal_profiles enable row level security;
alter table owner_portal.portal_audit_events enable row level security;
alter table owner_portal.portal_integrations enable row level security;
alter table owner_portal.portal_account_links enable row level security;

-- Browser users can read only their own portal role record.
-- No browser writes are granted; owner provisioning is an administrative operation.
revoke all on all tables in schema owner_portal from public, anon, authenticated;
grant select on owner_portal.portal_profiles to authenticated;

create policy "read own portal profile"
on owner_portal.portal_profiles for select
to authenticated
using (user_id = (select auth.uid()));

-- Audit, integrations and account-link records have no browser policies or grants.
-- Server-only operations use the project service role after requirePortalOwner().
grant all on all tables in schema owner_portal to service_role;

alter default privileges in schema owner_portal
  revoke all on tables from public, anon, authenticated;

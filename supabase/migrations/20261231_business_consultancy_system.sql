-- Ekhaya Business Consultancy: owner-managed client and assessment foundation.
-- Apply only in the approved non-production Supabase environment.
create extension if not exists pgcrypto;

create table if not exists public.consultancy_clients (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  contact_name text not null,
  email text,
  phone text,
  industry text,
  location text,
  business_size text,
  status text not null default 'prospect' check (status in ('prospect','active','paused','completed','archived')),
  notes text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists consultancy_clients_created_by_idx on public.consultancy_clients(created_by, created_at desc);
create index if not exists consultancy_clients_status_idx on public.consultancy_clients(status);

create table if not exists public.consultancy_assessments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.consultancy_clients(id) on delete cascade,
  assessment_name text not null default 'Business Health Assessment',
  status text not null default 'draft' check (status in ('draft','in_progress','completed','reviewed')),
  answers jsonb not null default '{}'::jsonb,
  category_scores jsonb not null default '{}'::jsonb,
  total_score integer,
  max_score integer not null default 250,
  score_band text,
  started_at timestamptz,
  completed_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint consultancy_assessments_score_range check (total_score is null or (total_score >= 50 and total_score <= max_score))
);

create index if not exists consultancy_assessments_client_idx on public.consultancy_assessments(client_id, created_at desc);

create table if not exists public.consultancy_engagements (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.consultancy_clients(id) on delete cascade,
  title text not null,
  package_name text,
  fee_zar numeric(12,2),
  status text not null default 'proposed' check (status in ('proposed','approved','in_progress','on_hold','completed','cancelled')),
  start_date date,
  target_end_date date,
  notes text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint consultancy_engagement_fee_nonnegative check (fee_zar is null or fee_zar >= 0)
);

create table if not exists public.consultancy_action_plans (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.consultancy_clients(id) on delete cascade,
  assessment_id uuid references public.consultancy_assessments(id) on delete set null,
  title text not null default '90-Day Business Improvement Plan',
  status text not null default 'draft' check (status in ('draft','active','completed','archived')),
  start_date date,
  target_end_date date,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.consultancy_plan_actions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.consultancy_action_plans(id) on delete cascade,
  title text not null,
  description text,
  priority text not null default 'medium' check (priority in ('low','medium','high','critical')),
  owner_name text,
  due_date date,
  status text not null default 'not_started' check (status in ('not_started','in_progress','blocked','completed')),
  progress_percent integer not null default 0 check (progress_percent between 0 and 100),
  notes text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.consultancy_kpi_reviews (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.consultancy_clients(id) on delete cascade,
  plan_id uuid references public.consultancy_action_plans(id) on delete set null,
  review_date date not null default current_date,
  revenue_zar numeric(14,2),
  expenses_zar numeric(14,2),
  profit_zar numeric(14,2),
  leads_count integer,
  new_customers integer,
  repeat_customers integer,
  conversion_rate numeric(6,2),
  stock_loss_zar numeric(14,2),
  staff_count integer,
  notes text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint consultancy_kpi_nonnegative check (
    (revenue_zar is null or revenue_zar >= 0) and
    (expenses_zar is null or expenses_zar >= 0) and
    (leads_count is null or leads_count >= 0) and
    (new_customers is null or new_customers >= 0) and
    (repeat_customers is null or repeat_customers >= 0)
  )
);

create table if not exists public.consultancy_reports (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.consultancy_clients(id) on delete cascade,
  assessment_id uuid references public.consultancy_assessments(id) on delete set null,
  title text not null,
  executive_summary text,
  findings jsonb not null default '[]'::jsonb,
  recommendations jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft','ready','shared','approved')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.consultancy_clients enable row level security;
alter table public.consultancy_assessments enable row level security;
alter table public.consultancy_engagements enable row level security;
alter table public.consultancy_action_plans enable row level security;
alter table public.consultancy_plan_actions enable row level security;
alter table public.consultancy_kpi_reviews enable row level security;
alter table public.consultancy_reports enable row level security;

-- Only the authenticated owner profile used by the existing master portal can access these records.
-- Admin/service role access remains server-only. No public/client-facing access is granted here.
do $$
declare t text;
begin
  foreach t in array array[
    'consultancy_clients','consultancy_assessments','consultancy_engagements',
    'consultancy_action_plans','consultancy_plan_actions','consultancy_kpi_reviews','consultancy_reports'
  ] loop
    execute format('drop policy if exists %I on public.%I', t || '_portal_owner_access', t);
    execute format(
      'create policy %I on public.%I for all to authenticated using (exists (select 1 from public.portal_owner_profile p where p.user_id = auth.uid() and p.role = ''owner'' and p.status = ''active'')) with check (exists (select 1 from public.portal_owner_profile p where p.user_id = auth.uid() and p.role = ''owner'' and p.status = ''active''))',
      t || '_portal_owner_access', t
    );
  end loop;
end $$;

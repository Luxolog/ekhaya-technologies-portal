-- Ekhaya Businesses registry foundation.
-- Apply only after explicit approval to the isolated owner_portal schema.
-- This migration does not modify Hub, POS, Price Checker or customer operational data.

create table if not exists owner_portal.business_products (
  product_key text primary key,
  display_name text not null,
  product_kind text not null check (product_kind in ('control_plane','commerce','operations','growth','intelligence','other')),
  status text not null default 'planned' check (status in ('planned','development','active','paused','retired')),
  base_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists owner_portal.industry_templates (
  id uuid primary key default gen_random_uuid(),
  template_key text not null unique,
  name text not null,
  description text not null default '',
  industry text not null,
  status text not null default 'active' check (status in ('draft','active','retired')),
  default_modules text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists owner_portal.module_catalog (
  id uuid primary key default gen_random_uuid(),
  module_key text not null unique,
  name text not null,
  description text not null default '',
  category text not null check (category in ('commerce','operations','marketing','intelligence','learning','administration','integration')),
  owning_product_key text references owner_portal.business_products(product_key),
  status text not null default 'available' check (status in ('available','beta','deprecated')),
  created_at timestamptz not null default now()
);

create table if not exists owner_portal.businesses (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  legal_name text,
  industry text not null,
  template_id uuid references owner_portal.industry_templates(id),
  status text not null default 'onboarding' check (status in ('onboarding','active','suspended','closed')),
  country_code char(2) not null default 'ZA',
  created_by uuid references auth.users(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists owner_portal.business_workspaces (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references owner_portal.businesses(id) on delete cascade,
  workspace_key text not null unique,
  display_name text not null,
  status text not null default 'provisioning' check (status in ('provisioning','active','suspended','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, id)
);

create table if not exists owner_portal.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references owner_portal.business_workspaces(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  email text,
  role text not null check (role in ('owner','admin','manager','staff','cashier','viewer')),
  status text not null default 'invited' check (status in ('invited','active','disabled')),
  created_at timestamptz not null default now(),
  check (user_id is not null or email is not null)
);

create unique index if not exists workspace_members_user_unique
  on owner_portal.workspace_members(workspace_id,user_id) where user_id is not null;
create unique index if not exists workspace_members_email_unique
  on owner_portal.workspace_members(workspace_id,lower(email)) where email is not null;

create table if not exists owner_portal.workspace_modules (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references owner_portal.business_workspaces(id) on delete cascade,
  module_id uuid not null references owner_portal.module_catalog(id),
  enabled boolean not null default true,
  configuration jsonb not null default '{}'::jsonb,
  activated_at timestamptz not null default now(),
  unique (workspace_id,module_id)
);

create table if not exists owner_portal.application_mappings (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references owner_portal.business_workspaces(id) on delete cascade,
  product_key text not null references owner_portal.business_products(product_key),
  external_tenant_ref text,
  external_workspace_ref text,
  status text not null default 'pending' check (status in ('pending','verified','disabled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id,product_key),
  unique (product_key,external_tenant_ref)
);

create index if not exists businesses_status_created_idx on owner_portal.businesses(status,created_at desc);
create index if not exists workspaces_business_idx on owner_portal.business_workspaces(business_id);
create index if not exists workspace_modules_workspace_idx on owner_portal.workspace_modules(workspace_id);
create index if not exists application_mappings_product_idx on owner_portal.application_mappings(product_key,status);

alter table owner_portal.business_products enable row level security;
alter table owner_portal.industry_templates enable row level security;
alter table owner_portal.module_catalog enable row level security;
alter table owner_portal.businesses enable row level security;
alter table owner_portal.business_workspaces enable row level security;
alter table owner_portal.workspace_members enable row level security;
alter table owner_portal.workspace_modules enable row level security;
alter table owner_portal.application_mappings enable row level security;

revoke all on owner_portal.business_products, owner_portal.industry_templates, owner_portal.module_catalog,
  owner_portal.businesses, owner_portal.business_workspaces, owner_portal.workspace_members,
  owner_portal.workspace_modules, owner_portal.application_mappings from public, anon, authenticated;
grant all on owner_portal.business_products, owner_portal.industry_templates, owner_portal.module_catalog,
  owner_portal.businesses, owner_portal.business_workspaces, owner_portal.workspace_members,
  owner_portal.workspace_modules, owner_portal.application_mappings to service_role;

insert into owner_portal.business_products(product_key,display_name,product_kind,status) values
 ('ekhaya_businesses','Ekhaya Businesses','control_plane','development'),
 ('ekhaya_hub','Ekhaya Hub','commerce','active'),
 ('ekhaya_pos','Ekhaya POS','operations','development'),
 ('ekhaya_elevate','Ekhaya Elevate','growth','development'),
 ('price_checker','Ekhaya Price Checker','intelligence','active')
on conflict (product_key) do nothing;

insert into owner_portal.module_catalog(module_key,name,description,category,owning_product_key) values
 ('bookings','Bookings & appointments','Customer bookings, availability and appointment management.','operations','ekhaya_hub'),
 ('calendar','Business calendar','Shared schedules, staff calendars and booking views.','operations','ekhaya_hub'),
 ('inventory','Inventory','Products, stock levels and stock movements.','commerce','ekhaya_pos'),
 ('point_of_sale','Point of sale','Cashier sales and transaction recording.','commerce','ekhaya_pos'),
 ('online_store','Online storefront','Public business website, products and collections.','commerce','ekhaya_hub'),
 ('quotations','Quotations','Create quotations and convert accepted quotes to sales.','commerce','ekhaya_hub'),
 ('marketing','Marketing tools','Campaigns, customer engagement and growth workflows.','marketing','ekhaya_elevate'),
 ('business_intelligence','Business intelligence','Operational metrics and performance insights.','intelligence','ekhaya_elevate'),
 ('test_builder','Test builder','Question banks, assessments, learner attempts and results.','learning','ekhaya_hub')
on conflict (module_key) do nothing;

insert into owner_portal.industry_templates(template_key,name,description,industry,default_modules) values
 ('retail','Retail business','Retail operations with products, inventory and point of sale.','retail',array['inventory','point_of_sale']),
 ('restaurant','Restaurant','Restaurant operations with POS, menu inventory and bookings.','food_service',array['inventory','point_of_sale','bookings','calendar']),
 ('cleaning_services','Cleaning services','Bookings, service calendar, retail products and POS.','cleaning_services',array['bookings','calendar','inventory','point_of_sale']),
 ('driving_school','Driving school','Learner management and online K53 assessments.','education',array['test_builder','calendar']),
 ('online_store','Online store','Public storefront, product catalogue and quotations.','ecommerce',array['online_store','inventory','quotations'])
on conflict (template_key) do nothing;

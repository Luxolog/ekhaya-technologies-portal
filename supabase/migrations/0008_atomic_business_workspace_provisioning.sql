-- Atomic business and workspace provisioning.
-- Apply only after the portal foundation migrations (0001-0007) are installed
-- in the explicitly approved, verified Owner Portal database.
-- This migration is additive and does not touch product operational databases.

-- Hub owns the business-facing inventory capability. POS remains a separate
-- execution product for cashier transactions and sales recording.
update owner_portal.module_catalog
set owning_product_key = 'ekhaya_hub'
where module_key = 'inventory';

create or replace function owner_portal.register_business_workspace(
  p_business_name text,
  p_template_key text,
  p_actor_user_id uuid,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_template record;
  v_business_id uuid;
  v_workspace_id uuid;
  v_workspace_key text;
  v_module_count integer;
  v_expected_count integer;
begin
  if p_actor_user_id is null then
    raise exception 'Authenticated owner is required' using errcode = '22023';
  end if;

  if not exists (
    select 1
    from owner_portal.portal_profiles pp
    where pp.user_id = p_actor_user_id
      and pp.role = 'owner'
      and pp.status = 'active'
  ) then
    raise exception 'Active portal owner access is required' using errcode = '42501';
  end if;

  if p_business_name is null
     or length(btrim(p_business_name)) < 2
     or length(btrim(p_business_name)) > 140 then
    raise exception 'Business name must be between 2 and 140 characters' using errcode = '22023';
  end if;

  if p_template_key is null or length(btrim(p_template_key)) = 0 then
    raise exception 'An active industry template is required' using errcode = '22023';
  end if;

  select id, industry, default_modules
    into v_template
  from owner_portal.industry_templates
  where template_key = btrim(p_template_key)
    and status = 'active';

  if not found then
    raise exception 'Selected industry template is unavailable' using errcode = '22023';
  end if;

  v_expected_count := coalesce(cardinality(v_template.default_modules), 0);

  select count(*)
    into v_module_count
  from owner_portal.module_catalog mc
  where mc.module_key = any(coalesce(v_template.default_modules, array[]::text[]))
    and mc.status in ('available', 'beta');

  if v_module_count <> v_expected_count then
    raise exception 'One or more default template modules are unavailable' using errcode = '23514';
  end if;

  insert into owner_portal.businesses (
    business_name, industry, template_id, created_by
  ) values (
    btrim(p_business_name), v_template.industry, v_template.id, p_actor_user_id
  )
  returning id into v_business_id;

  v_workspace_key := 'ws_' || replace(v_business_id::text, '-', '');
  insert into owner_portal.business_workspaces (
    business_id, workspace_key, display_name, status
  ) values (
    v_business_id, v_workspace_key, btrim(p_business_name), 'provisioning'
  )
  returning id into v_workspace_id;

  insert into owner_portal.workspace_modules (workspace_id, module_id)
  select v_workspace_id, mc.id
  from owner_portal.module_catalog mc
  where mc.module_key = any(coalesce(v_template.default_modules, array[]::text[]))
    and mc.status in ('available', 'beta');

  insert into owner_portal.workspace_members (
    workspace_id, user_id, role, status
  ) values (
    v_workspace_id, p_actor_user_id, 'owner', 'active'
  );

  update owner_portal.business_workspaces
  set status = 'active', updated_at = now()
  where id = v_workspace_id;

  update owner_portal.businesses
  set status = 'active', updated_at = now()
  where id = v_business_id;

  insert into owner_portal.portal_audit_events (
    actor_user_id, action, target_type, target_ref, outcome, request_id, metadata
  ) values (
    p_actor_user_id,
    'business.registry.created',
    'business',
    v_business_id::text,
    'success',
    p_request_id::text,
    jsonb_build_object(
      'template_key', btrim(p_template_key),
      'workspace_id', v_workspace_id
    )
  );

  return jsonb_build_object(
    'business', jsonb_build_object(
      'id', v_business_id,
      'business_name', btrim(p_business_name),
      'industry', v_template.industry,
      'status', 'active',
      'created_at', now()
    ),
    'workspaceId', v_workspace_id,
    'workspaceKey', v_workspace_key
  );
end;
$$;

revoke all on function owner_portal.register_business_workspace(text, text, uuid, uuid)
  from public, anon, authenticated;
grant execute on function owner_portal.register_business_workspace(text, text, uuid, uuid)
  to service_role;

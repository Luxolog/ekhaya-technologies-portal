-- Rollback-only integration test for business workspace provisioning.
-- Run against a migrated, isolated Owner Portal database with an active owner
-- profile. The test creates one temporary workspace and always rolls it back.
-- It does not call product databases or leave test records behind.

begin;

do $test$
declare
  v_owner uuid;
  v_result jsonb;
  v_business_id uuid;
  v_workspace_id uuid;
  v_workspace_key text;
  v_module_count integer;
  v_audit_count integer;
  v_before_businesses bigint;
  v_after_businesses bigint;
begin
  select user_id into v_owner
  from owner_portal.portal_profiles
  where role = 'owner' and status = 'active'
  order by created_at
  limit 1;

  if v_owner is null then
    raise exception 'No active portal owner fixture exists';
  end if;

  select count(*) into v_before_businesses from owner_portal.businesses;

  v_result := public.register_business_workspace(
    'Ekhaya Registry Integration Test',
    'cleaning_services',
    v_owner,
    gen_random_uuid()
  );

  v_business_id := (v_result #>> '{business,id}')::uuid;
  v_workspace_id := (v_result ->> 'workspaceId')::uuid;
  v_workspace_key := v_result ->> 'workspaceKey';

  if v_business_id is null or v_workspace_id is null or v_workspace_key is null then
    raise exception 'Provisioning RPC did not return business/workspace identifiers';
  end if;

  if not exists (
    select 1 from owner_portal.businesses
    where id = v_business_id
      and status = 'active'
      and business_name = 'Ekhaya Registry Integration Test'
  ) then
    raise exception 'Business row was not created active';
  end if;

  if not exists (
    select 1 from owner_portal.business_workspaces
    where id = v_workspace_id
      and business_id = v_business_id
      and status = 'active'
  ) then
    raise exception 'Workspace row was not created active';
  end if;

  if not exists (
    select 1 from owner_portal.workspace_members
    where workspace_id = v_workspace_id
      and user_id = v_owner
      and role = 'owner'
      and status = 'active'
  ) then
    raise exception 'Active owner membership missing';
  end if;

  select count(*) into v_module_count
  from owner_portal.workspace_modules wm
  join owner_portal.module_catalog mc on mc.id = wm.module_id
  where wm.workspace_id = v_workspace_id
    and wm.enabled
    and mc.module_key = any(array['bookings', 'calendar', 'inventory', 'point_of_sale']);

  if v_module_count <> 4 then
    raise exception 'Cleaning template expected 4 enabled modules; got %', v_module_count;
  end if;

  select count(*) into v_audit_count
  from owner_portal.portal_audit_events
  where actor_user_id = v_owner
    and action = 'business.registry.created'
    and target_ref = v_business_id::text
    and outcome = 'success';

  if v_audit_count < 1 then
    raise exception 'Successful provisioning audit event missing';
  end if;

  begin
    perform public.register_business_workspace(
      'Invalid Template Test',
      'template-that-does-not-exist',
      v_owner,
      gen_random_uuid()
    );
    raise exception 'Invalid template unexpectedly succeeded';
  exception when sqlstate '22023' then
    null;
  end;

  begin
    perform public.register_business_workspace(
      'Unauthorised Actor Test',
      'cleaning_services',
      gen_random_uuid(),
      gen_random_uuid()
    );
    raise exception 'Unauthorised actor unexpectedly succeeded';
  exception when sqlstate '42501' then
    null;
  end;

  select count(*) into v_after_businesses from owner_portal.businesses;
  if v_after_businesses <> v_before_businesses + 1 then
    raise exception 'Invalid template request created partial business data';
  end if;

  raise notice 'PASS: atomic business/workspace/modules/membership/audit and invalid-template rejection';
end;
$test$;

rollback;

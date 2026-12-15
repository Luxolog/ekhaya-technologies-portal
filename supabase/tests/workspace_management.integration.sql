-- Rollback-only integration test for Ekhaya Businesses workspace administration.
-- Requires migrations 0001-0010 and one active owner profile.
-- Creates two temporary workspaces and always rolls all changes back.

begin;

do $test$
declare
  v_owner uuid;
  v_a jsonb;
  v_b jsonb;
  v_workspace_a uuid;
  v_workspace_b uuid;
  v_business_a uuid;
  v_member_first jsonb;
  v_member_second jsonb;
  v_mapping jsonb;
  v_module_id uuid;
  v_count integer;
begin
  select user_id into v_owner
  from owner_portal.portal_profiles
  where role = 'owner' and status = 'active'
  order by created_at
  limit 1;

  if v_owner is null then
    raise exception 'No active portal owner fixture exists';
  end if;

  v_a := public.register_business_workspace(
    'Workspace Management Test A', 'cleaning_services', v_owner, gen_random_uuid()
  );
  v_b := public.register_business_workspace(
    'Workspace Management Test B', 'cleaning_services', v_owner, gen_random_uuid()
  );
  v_business_a := (v_a #>> '{business,id}')::uuid;
  v_workspace_a := (v_a ->> 'workspaceId')::uuid;
  v_workspace_b := (v_b ->> 'workspaceId')::uuid;

  if v_business_a is null or v_workspace_a is null or v_workspace_b is null then
    raise exception 'Test workspace provisioning failed';
  end if;

  -- Module enable/disable and audit trail.
  select id into v_module_id
  from owner_portal.module_catalog where module_key = 'inventory';

  perform public.set_workspace_module_enabled(
    v_workspace_a, 'inventory', false, v_owner, gen_random_uuid()
  );
  if not exists (
    select 1 from owner_portal.workspace_modules
    where workspace_id = v_workspace_a and module_id = v_module_id and enabled = false
  ) then raise exception 'Module disable did not persist'; end if;

  perform public.set_workspace_module_enabled(
    v_workspace_a, 'inventory', true, v_owner, gen_random_uuid()
  );
  if not exists (
    select 1 from owner_portal.workspace_modules
    where workspace_id = v_workspace_a and module_id = v_module_id and enabled = true
  ) then raise exception 'Module enable did not persist'; end if;

  -- Unknown module and workspace must be rejected.
  begin
    perform public.set_workspace_module_enabled(
      v_workspace_a, 'module_that_does_not_exist', true, v_owner, gen_random_uuid()
    );
    raise exception 'Unknown module unexpectedly succeeded';
  exception when sqlstate '22023' then null;
  end;

  begin
    perform public.set_workspace_module_enabled(
      gen_random_uuid(), 'inventory', true, v_owner, gen_random_uuid()
    );
    raise exception 'Unknown workspace unexpectedly succeeded';
  exception when sqlstate 'P0002' then null;
  end;

  -- Only an active owner may administer workspaces.
  begin
    perform public.set_workspace_module_enabled(
      v_workspace_a, 'inventory', false, gen_random_uuid(), gen_random_uuid()
    );
    raise exception 'Non-owner actor unexpectedly succeeded';
  exception when sqlstate '42501' then null;
  end;

  -- Member upsert: repeated email updates the same row.
  v_member_first := public.set_workspace_member(
    v_workspace_a, 'Pilot.Staff@Example.com', 'cashier', 'invited', v_owner, gen_random_uuid()
  );
  v_member_second := public.set_workspace_member(
    v_workspace_a, 'pilot.staff@example.com', 'manager', 'active', v_owner, gen_random_uuid()
  );

  if (v_member_first ->> 'member_id') <> (v_member_second ->> 'member_id') then
    raise exception 'Member email upsert created a duplicate row';
  end if;
  if (v_member_second ->> 'role') <> 'manager' or (v_member_second ->> 'status') <> 'active' then
    raise exception 'Member upsert did not update role/status';
  end if;

  begin
    perform public.set_workspace_member(
      v_workspace_a, 'owner-promotion@example.com', 'owner', 'active', v_owner, gen_random_uuid()
    );
    raise exception 'Owner role promotion unexpectedly succeeded';
  exception when sqlstate '22023' then null;
  end;

  begin
    perform public.set_workspace_member(
      v_workspace_a, 'bad-email', 'staff', 'invited', v_owner, gen_random_uuid()
    );
    raise exception 'Invalid email unexpectedly succeeded';
  exception when sqlstate '22023' then null;
  end;

  -- Product mapping must remain pending until a separate verification process.
  v_mapping := public.register_workspace_product_mapping(
    v_workspace_a, 'ekhaya_hub', 'workspace-management-test-tenant',
    'workspace-management-test-a', v_owner, gen_random_uuid()
  );
  if (v_mapping ->> 'status') <> 'pending' then
    raise exception 'New product mapping was not left pending';
  end if;

  -- A tenant reference already claimed by another workspace must not overwrite
  -- the original mapping or create a second mapping.
  begin
    perform public.register_workspace_product_mapping(
      v_workspace_b, 'ekhaya_hub', 'workspace-management-test-tenant',
      'workspace-management-test-b', v_owner, gen_random_uuid()
    );
    raise exception 'Duplicate external tenant mapping unexpectedly succeeded';
  exception when unique_violation then null;
  end;

  if not exists (
    select 1 from owner_portal.application_mappings
    where workspace_id = v_workspace_a
      and product_key = 'ekhaya_hub'
      and external_tenant_ref = 'workspace-management-test-tenant'
      and status = 'pending'
  ) then raise exception 'Original product mapping was changed'; end if;

  select count(*) into v_count
  from owner_portal.application_mappings
  where product_key = 'ekhaya_hub'
    and external_tenant_ref = 'workspace-management-test-tenant';
  if v_count <> 1 then raise exception 'Duplicate tenant mapping was persisted'; end if;

  -- Audit events are written for successful management operations.
  select count(*) into v_count
  from owner_portal.portal_audit_events
  where actor_user_id = v_owner
    and target_ref in (v_workspace_a::text, (v_member_second ->> 'member_id'))
    and outcome = 'success'
    and action in (
      'workspace.module.enabled',
      'workspace.module.disabled',
      'workspace.member.upserted'
    );
  if v_count < 4 then raise exception 'Workspace management audit events are incomplete'; end if;

  raise notice 'PASS: module controls, owner enforcement, member upsert/validation, pending product mapping, uniqueness and audit trail';
end;
$test$;

rollback;

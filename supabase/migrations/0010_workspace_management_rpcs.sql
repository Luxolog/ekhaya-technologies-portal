-- Ekhaya Businesses workspace administration RPCs.
-- Draft migration: do not apply until separately approved for the Owner Portal DB.
-- Product databases and operational ledgers are not modified.

create or replace function owner_portal.set_workspace_module_enabled(
  p_workspace_id uuid, p_module_key text, p_enabled boolean,
  p_actor_user_id uuid, p_request_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_module_id uuid; v_business_id uuid; v_previous boolean;
begin
  if p_actor_user_id is null or not exists (
    select 1 from owner_portal.portal_profiles pp
    where pp.user_id = p_actor_user_id and pp.role = 'owner' and pp.status = 'active'
  ) then raise exception 'Active portal owner access is required' using errcode = '42501'; end if;
  if p_request_id is null or p_workspace_id is null or p_module_key is null or p_enabled is null then
    raise exception 'Workspace, module and enabled state are required' using errcode = '22023';
  end if;
  select bw.business_id into v_business_id
  from owner_portal.business_workspaces bw
  where bw.id = p_workspace_id and bw.status = 'active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode = 'P0002'; end if;
  select mc.id into v_module_id from owner_portal.module_catalog mc
  where mc.module_key = p_module_key and mc.status in ('available','beta');
  if v_module_id is null then raise exception 'Module is unavailable' using errcode = '22023'; end if;
  select wm.enabled into v_previous from owner_portal.workspace_modules wm
  where wm.workspace_id = p_workspace_id and wm.module_id = v_module_id;
  insert into owner_portal.workspace_modules(workspace_id,module_id,enabled)
  values(p_workspace_id,v_module_id,p_enabled)
  on conflict(workspace_id,module_id) do update set enabled=excluded.enabled;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.module.' || case when p_enabled then 'enabled' else 'disabled' end,
    'workspace',p_workspace_id::text,'success',p_request_id::text,
    jsonb_build_object('business_id',v_business_id,'module_key',p_module_key,'previous_enabled',v_previous,'enabled',p_enabled));
  return jsonb_build_object('workspace_id',p_workspace_id,'module_key',p_module_key,'enabled',p_enabled);
end; $$;

create or replace function owner_portal.set_workspace_member(
  p_workspace_id uuid, p_email text, p_role text, p_status text,
  p_actor_user_id uuid, p_request_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_member_id uuid; v_business_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from owner_portal.portal_profiles pp
    where pp.user_id = p_actor_user_id and pp.role = 'owner' and pp.status = 'active'
  ) then raise exception 'Active portal owner access is required' using errcode = '42501'; end if;
  if p_request_id is null or p_workspace_id is null or p_email is null or length(btrim(p_email)) > 254
     or btrim(p_email) !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}$'
     or p_role is null or p_role not in ('admin','manager','staff','cashier','viewer')
     or p_status is null or p_status not in ('invited','active','disabled') then
    raise exception 'Valid email, non-owner role and member status are required' using errcode = '22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode = 'P0002'; end if;
  insert into owner_portal.workspace_members(workspace_id,email,role,status)
  values(p_workspace_id,lower(btrim(p_email)),p_role,p_status)
  on conflict(workspace_id,lower(email)) where email is not null
  do update set role=excluded.role,status=excluded.status
  returning id into v_member_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.member.upserted','workspace_member',v_member_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,
      'email',lower(btrim(p_email)),'role',p_role,'status',p_status));
  return jsonb_build_object('member_id',v_member_id,'email',lower(btrim(p_email)),'role',p_role,'status',p_status);
end; $$;

create or replace function owner_portal.register_workspace_product_mapping(
  p_workspace_id uuid, p_product_key text, p_external_tenant_ref text,
  p_external_workspace_ref text, p_actor_user_id uuid, p_request_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_mapping_id uuid; v_business_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from owner_portal.portal_profiles pp
    where pp.user_id=p_actor_user_id and pp.role='owner' and pp.status='active'
  ) then raise exception 'Active portal owner access is required' using errcode='42501'; end if;
  if p_request_id is null or p_workspace_id is null or p_product_key is null or length(btrim(p_product_key))=0 then
    raise exception 'Workspace and product are required' using errcode='22023';
  end if;
  if p_external_tenant_ref is not null and length(p_external_tenant_ref)>255
     or p_external_workspace_ref is not null and length(p_external_workspace_ref)>255 then
    raise exception 'External references must be 255 characters or fewer' using errcode='22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode='P0002'; end if;
  if not exists(select 1 from owner_portal.business_products bp
    where bp.product_key=p_product_key and bp.status in ('active','development')) then
    raise exception 'Product is not connectable' using errcode='22023';
  end if;
  insert into owner_portal.application_mappings(workspace_id,product_key,external_tenant_ref,external_workspace_ref,status)
  values(p_workspace_id,p_product_key,nullif(btrim(p_external_tenant_ref),''),nullif(btrim(p_external_workspace_ref),''),'pending')
  on conflict(workspace_id,product_key) do update set
    external_tenant_ref=excluded.external_tenant_ref,
    external_workspace_ref=excluded.external_workspace_ref,
    status='pending',updated_at=now()
  returning id into v_mapping_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.product_mapping.registered','application_mapping',v_mapping_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,'product_key',p_product_key));
  return jsonb_build_object('mapping_id',v_mapping_id,'product_key',p_product_key,'status','pending');
end; $$;

revoke all on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

create or replace function public.set_workspace_module_enabled(
 p_workspace_id uuid,p_module_key text,p_enabled boolean,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_module_enabled(p_workspace_id,p_module_key,p_enabled,p_actor_user_id,p_request_id); $$;
create or replace function public.set_workspace_member(
 p_workspace_id uuid,p_email text,p_role text,p_status text,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_member(p_workspace_id,p_email,p_role,p_status,p_actor_user_id,p_request_id); $$;
create or replace function public.register_workspace_product_mapping(
 p_workspace_id uuid,p_product_key text,p_external_tenant_ref text,p_external_workspace_ref text,
 p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.register_workspace_product_mapping(p_workspace_id,p_product_key,p_external_tenant_ref,p_external_workspace_ref,p_actor_user_id,p_request_id); $$;

revoke all on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

     or p_role is null or p_role not in ('admin','manager','staff','cashier','viewer')
     or p_status is null or p_status not in ('invited','active','disabled') then
    raise exception 'Valid email, non-owner role and member status are required' using errcode = '22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode = 'P0002'; end if;
  insert into owner_portal.workspace_members(workspace_id,email,role,status)
  values(p_workspace_id,lower(btrim(p_email)),p_role,p_status)
  on conflict(workspace_id,lower(email)) where email is not null
  do update set role=excluded.role,status=excluded.status
  returning id into v_member_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.member.upserted','workspace_member',v_member_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,
      'email',lower(btrim(p_email)),'role',p_role,'status',p_status));
  return jsonb_build_object('member_id',v_member_id,'email',lower(btrim(p_email)),'role',p_role,'status',p_status);
end; $$;

create or replace function owner_portal.register_workspace_product_mapping(
  p_workspace_id uuid, p_product_key text, p_external_tenant_ref text,
  p_external_workspace_ref text, p_actor_user_id uuid, p_request_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_mapping_id uuid; v_business_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from owner_portal.portal_profiles pp
    where pp.user_id=p_actor_user_id and pp.role='owner' and pp.status='active'
  ) then raise exception 'Active portal owner access is required' using errcode='42501'; end if;
  if p_workspace_id is null or p_product_key is null or length(btrim(p_product_key))=0 then
    raise exception 'Workspace and product are required' using errcode='22023';
  end if;
  if p_external_tenant_ref is not null and length(p_external_tenant_ref)>255
     or p_external_workspace_ref is not null and length(p_external_workspace_ref)>255 then
    raise exception 'External references must be 255 characters or fewer' using errcode='22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode='P0002'; end if;
  if not exists(select 1 from owner_portal.business_products bp
    where bp.product_key=p_product_key and bp.status in ('active','development')) then
    raise exception 'Product is not connectable' using errcode='22023';
  end if;
  insert into owner_portal.application_mappings(workspace_id,product_key,external_tenant_ref,external_workspace_ref,status)
  values(p_workspace_id,p_product_key,nullif(btrim(p_external_tenant_ref),''),nullif(btrim(p_external_workspace_ref),''),'pending')
  on conflict(workspace_id,product_key) do update set
    external_tenant_ref=excluded.external_tenant_ref,
    external_workspace_ref=excluded.external_workspace_ref,
    status='pending',updated_at=now()
  returning id into v_mapping_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.product_mapping.registered','application_mapping',v_mapping_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,'product_key',p_product_key));
  return jsonb_build_object('mapping_id',v_mapping_id,'product_key',p_product_key,'status','pending');
end; $$;

revoke all on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

create or replace function public.set_workspace_module_enabled(
 p_workspace_id uuid,p_module_key text,p_enabled boolean,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_module_enabled(p_workspace_id,p_module_key,p_enabled,p_actor_user_id,p_request_id); $$;
create or replace function public.set_workspace_member(
 p_workspace_id uuid,p_email text,p_role text,p_status text,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_member(p_workspace_id,p_email,p_role,p_status,p_actor_user_id,p_request_id); $$;
create or replace function public.register_workspace_product_mapping(
 p_workspace_id uuid,p_product_key text,p_external_tenant_ref text,p_external_workspace_ref text,
 p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.register_workspace_product_mapping(p_workspace_id,p_product_key,p_external_tenant_ref,p_external_workspace_ref,p_actor_user_id,p_request_id); $$;

revoke all on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

     or p_role is null or p_role not in ('admin','manager','staff','cashier','viewer')
     or p_status is null or p_status not in ('invited','active','disabled') then
    raise exception 'Valid email, non-owner role and member status are required' using errcode = '22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode = 'P0002'; end if;
  insert into owner_portal.workspace_members(workspace_id,email,role,status)
  values(p_workspace_id,lower(btrim(p_email)),p_role,p_status)
  on conflict(workspace_id,lower(email)) where email is not null
  do update set role=excluded.role,status=excluded.status
  returning id into v_member_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.member.upserted','workspace_member',v_member_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,
      'email',lower(btrim(p_email)),'role',p_role,'status',p_status));
  return jsonb_build_object('member_id',v_member_id,'email',lower(btrim(p_email)),'role',p_role,'status',p_status);
end; $$;

create or replace function owner_portal.register_workspace_product_mapping(
  p_workspace_id uuid, p_product_key text, p_external_tenant_ref text,
  p_external_workspace_ref text, p_actor_user_id uuid, p_request_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_mapping_id uuid; v_business_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from owner_portal.portal_profiles pp
    where pp.user_id=p_actor_user_id and pp.role='owner' and pp.status='active'
  ) then raise exception 'Active portal owner access is required' using errcode='42501'; end if;
  if p_request_id is null or p_workspace_id is null or p_product_key is null or length(btrim(p_product_key))=0 then
    raise exception 'Workspace and product are required' using errcode='22023';
  end if;
  if p_external_tenant_ref is not null and length(p_external_tenant_ref)>255
     or p_external_workspace_ref is not null and length(p_external_workspace_ref)>255 then
    raise exception 'External references must be 255 characters or fewer' using errcode='22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode='P0002'; end if;
  if not exists(select 1 from owner_portal.business_products bp
    where bp.product_key=p_product_key and bp.status in ('active','development')) then
    raise exception 'Product is not connectable' using errcode='22023';
  end if;
  insert into owner_portal.application_mappings(workspace_id,product_key,external_tenant_ref,external_workspace_ref,status)
  values(p_workspace_id,p_product_key,nullif(btrim(p_external_tenant_ref),''),nullif(btrim(p_external_workspace_ref),''),'pending')
  on conflict(workspace_id,product_key) do update set
    external_tenant_ref=excluded.external_tenant_ref,
    external_workspace_ref=excluded.external_workspace_ref,
    status='pending',updated_at=now()
  returning id into v_mapping_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.product_mapping.registered','application_mapping',v_mapping_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,'product_key',p_product_key));
  return jsonb_build_object('mapping_id',v_mapping_id,'product_key',p_product_key,'status','pending');
end; $$;

revoke all on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

create or replace function public.set_workspace_module_enabled(
 p_workspace_id uuid,p_module_key text,p_enabled boolean,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_module_enabled(p_workspace_id,p_module_key,p_enabled,p_actor_user_id,p_request_id); $$;
create or replace function public.set_workspace_member(
 p_workspace_id uuid,p_email text,p_role text,p_status text,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_member(p_workspace_id,p_email,p_role,p_status,p_actor_user_id,p_request_id); $$;
create or replace function public.register_workspace_product_mapping(
 p_workspace_id uuid,p_product_key text,p_external_tenant_ref text,p_external_workspace_ref text,
 p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.register_workspace_product_mapping(p_workspace_id,p_product_key,p_external_tenant_ref,p_external_workspace_ref,p_actor_user_id,p_request_id); $$;

revoke all on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

     or p_role is null or p_role not in ('admin','manager','staff','cashier','viewer')
     or p_status is null or p_status not in ('invited','active','disabled') then
    raise exception 'Valid email, non-owner role and member status are required' using errcode = '22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode = 'P0002'; end if;
  insert into owner_portal.workspace_members(workspace_id,email,role,status)
  values(p_workspace_id,lower(btrim(p_email)),p_role,p_status)
  on conflict(workspace_id,lower(email)) where email is not null
  do update set role=excluded.role,status=excluded.status
  returning id into v_member_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.member.upserted','workspace_member',v_member_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,
      'email',lower(btrim(p_email)),'role',p_role,'status',p_status));
  return jsonb_build_object('member_id',v_member_id,'email',lower(btrim(p_email)),'role',p_role,'status',p_status);
end; $$;

create or replace function owner_portal.register_workspace_product_mapping(
  p_workspace_id uuid, p_product_key text, p_external_tenant_ref text,
  p_external_workspace_ref text, p_actor_user_id uuid, p_request_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_mapping_id uuid; v_business_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from owner_portal.portal_profiles pp
    where pp.user_id=p_actor_user_id and pp.role='owner' and pp.status='active'
  ) then raise exception 'Active portal owner access is required' using errcode='42501'; end if;
  if p_workspace_id is null or p_product_key is null or length(btrim(p_product_key))=0 then
    raise exception 'Workspace and product are required' using errcode='22023';
  end if;
  if p_external_tenant_ref is not null and length(p_external_tenant_ref)>255
     or p_external_workspace_ref is not null and length(p_external_workspace_ref)>255 then
    raise exception 'External references must be 255 characters or fewer' using errcode='22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode='P0002'; end if;
  if not exists(select 1 from owner_portal.business_products bp
    where bp.product_key=p_product_key and bp.status in ('active','development')) then
    raise exception 'Product is not connectable' using errcode='22023';
  end if;
  insert into owner_portal.application_mappings(workspace_id,product_key,external_tenant_ref,external_workspace_ref,status)
  values(p_workspace_id,p_product_key,nullif(btrim(p_external_tenant_ref),''),nullif(btrim(p_external_workspace_ref),''),'pending')
  on conflict(workspace_id,product_key) do update set
    external_tenant_ref=excluded.external_tenant_ref,
    external_workspace_ref=excluded.external_workspace_ref,
    status='pending',updated_at=now()
  returning id into v_mapping_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.product_mapping.registered','application_mapping',v_mapping_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,'product_key',p_product_key));
  return jsonb_build_object('mapping_id',v_mapping_id,'product_key',p_product_key,'status','pending');
end; $$;

revoke all on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

create or replace function public.set_workspace_module_enabled(
 p_workspace_id uuid,p_module_key text,p_enabled boolean,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_module_enabled(p_workspace_id,p_module_key,p_enabled,p_actor_user_id,p_request_id); $$;
create or replace function public.set_workspace_member(
 p_workspace_id uuid,p_email text,p_role text,p_status text,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_member(p_workspace_id,p_email,p_role,p_status,p_actor_user_id,p_request_id); $$;
create or replace function public.register_workspace_product_mapping(
 p_workspace_id uuid,p_product_key text,p_external_tenant_ref text,p_external_workspace_ref text,
 p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.register_workspace_product_mapping(p_workspace_id,p_product_key,p_external_tenant_ref,p_external_workspace_ref,p_actor_user_id,p_request_id); $$;

revoke all on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

     or p_status is null or p_status not in ('invited','active','disabled') then
    raise exception 'Valid email, non-owner role and member status are required' using errcode = '22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode = 'P0002'; end if;
  insert into owner_portal.workspace_members(workspace_id,email,role,status)
  values(p_workspace_id,lower(btrim(p_email)),p_role,p_status)
  on conflict(workspace_id,lower(email)) where email is not null
  do update set role=excluded.role,status=excluded.status
  returning id into v_member_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.member.upserted','workspace_member',v_member_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,
      'email',lower(btrim(p_email)),'role',p_role,'status',p_status));
  return jsonb_build_object('member_id',v_member_id,'email',lower(btrim(p_email)),'role',p_role,'status',p_status);
end; $$;

create or replace function owner_portal.register_workspace_product_mapping(
  p_workspace_id uuid, p_product_key text, p_external_tenant_ref text,
  p_external_workspace_ref text, p_actor_user_id uuid, p_request_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_mapping_id uuid; v_business_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from owner_portal.portal_profiles pp
    where pp.user_id=p_actor_user_id and pp.role='owner' and pp.status='active'
  ) then raise exception 'Active portal owner access is required' using errcode='42501'; end if;
  if p_request_id is null or p_workspace_id is null or p_product_key is null or length(btrim(p_product_key))=0 then
    raise exception 'Workspace and product are required' using errcode='22023';
  end if;
  if p_external_tenant_ref is not null and length(p_external_tenant_ref)>255
     or p_external_workspace_ref is not null and length(p_external_workspace_ref)>255 then
    raise exception 'External references must be 255 characters or fewer' using errcode='22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode='P0002'; end if;
  if not exists(select 1 from owner_portal.business_products bp
    where bp.product_key=p_product_key and bp.status in ('active','development')) then
    raise exception 'Product is not connectable' using errcode='22023';
  end if;
  insert into owner_portal.application_mappings(workspace_id,product_key,external_tenant_ref,external_workspace_ref,status)
  values(p_workspace_id,p_product_key,nullif(btrim(p_external_tenant_ref),''),nullif(btrim(p_external_workspace_ref),''),'pending')
  on conflict(workspace_id,product_key) do update set
    external_tenant_ref=excluded.external_tenant_ref,
    external_workspace_ref=excluded.external_workspace_ref,
    status='pending',updated_at=now()
  returning id into v_mapping_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.product_mapping.registered','application_mapping',v_mapping_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,'product_key',p_product_key));
  return jsonb_build_object('mapping_id',v_mapping_id,'product_key',p_product_key,'status','pending');
end; $$;

revoke all on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

create or replace function public.set_workspace_module_enabled(
 p_workspace_id uuid,p_module_key text,p_enabled boolean,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_module_enabled(p_workspace_id,p_module_key,p_enabled,p_actor_user_id,p_request_id); $$;
create or replace function public.set_workspace_member(
 p_workspace_id uuid,p_email text,p_role text,p_status text,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_member(p_workspace_id,p_email,p_role,p_status,p_actor_user_id,p_request_id); $$;
create or replace function public.register_workspace_product_mapping(
 p_workspace_id uuid,p_product_key text,p_external_tenant_ref text,p_external_workspace_ref text,
 p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.register_workspace_product_mapping(p_workspace_id,p_product_key,p_external_tenant_ref,p_external_workspace_ref,p_actor_user_id,p_request_id); $$;

revoke all on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

     or p_role is null or p_role not in ('admin','manager','staff','cashier','viewer')
     or p_status is null or p_status not in ('invited','active','disabled') then
    raise exception 'Valid email, non-owner role and member status are required' using errcode = '22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode = 'P0002'; end if;
  insert into owner_portal.workspace_members(workspace_id,email,role,status)
  values(p_workspace_id,lower(btrim(p_email)),p_role,p_status)
  on conflict(workspace_id,lower(email)) where email is not null
  do update set role=excluded.role,status=excluded.status
  returning id into v_member_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.member.upserted','workspace_member',v_member_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,
      'email',lower(btrim(p_email)),'role',p_role,'status',p_status));
  return jsonb_build_object('member_id',v_member_id,'email',lower(btrim(p_email)),'role',p_role,'status',p_status);
end; $$;

create or replace function owner_portal.register_workspace_product_mapping(
  p_workspace_id uuid, p_product_key text, p_external_tenant_ref text,
  p_external_workspace_ref text, p_actor_user_id uuid, p_request_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_mapping_id uuid; v_business_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from owner_portal.portal_profiles pp
    where pp.user_id=p_actor_user_id and pp.role='owner' and pp.status='active'
  ) then raise exception 'Active portal owner access is required' using errcode='42501'; end if;
  if p_workspace_id is null or p_product_key is null or length(btrim(p_product_key))=0 then
    raise exception 'Workspace and product are required' using errcode='22023';
  end if;
  if p_external_tenant_ref is not null and length(p_external_tenant_ref)>255
     or p_external_workspace_ref is not null and length(p_external_workspace_ref)>255 then
    raise exception 'External references must be 255 characters or fewer' using errcode='22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode='P0002'; end if;
  if not exists(select 1 from owner_portal.business_products bp
    where bp.product_key=p_product_key and bp.status in ('active','development')) then
    raise exception 'Product is not connectable' using errcode='22023';
  end if;
  insert into owner_portal.application_mappings(workspace_id,product_key,external_tenant_ref,external_workspace_ref,status)
  values(p_workspace_id,p_product_key,nullif(btrim(p_external_tenant_ref),''),nullif(btrim(p_external_workspace_ref),''),'pending')
  on conflict(workspace_id,product_key) do update set
    external_tenant_ref=excluded.external_tenant_ref,
    external_workspace_ref=excluded.external_workspace_ref,
    status='pending',updated_at=now()
  returning id into v_mapping_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.product_mapping.registered','application_mapping',v_mapping_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,'product_key',p_product_key));
  return jsonb_build_object('mapping_id',v_mapping_id,'product_key',p_product_key,'status','pending');
end; $$;

revoke all on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

create or replace function public.set_workspace_module_enabled(
 p_workspace_id uuid,p_module_key text,p_enabled boolean,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_module_enabled(p_workspace_id,p_module_key,p_enabled,p_actor_user_id,p_request_id); $$;
create or replace function public.set_workspace_member(
 p_workspace_id uuid,p_email text,p_role text,p_status text,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_member(p_workspace_id,p_email,p_role,p_status,p_actor_user_id,p_request_id); $$;
create or replace function public.register_workspace_product_mapping(
 p_workspace_id uuid,p_product_key text,p_external_tenant_ref text,p_external_workspace_ref text,
 p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.register_workspace_product_mapping(p_workspace_id,p_product_key,p_external_tenant_ref,p_external_workspace_ref,p_actor_user_id,p_request_id); $$;

revoke all on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

     or p_role is null or p_role not in ('admin','manager','staff','cashier','viewer')
     or p_status is null or p_status not in ('invited','active','disabled') then
    raise exception 'Valid email, non-owner role and member status are required' using errcode = '22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode = 'P0002'; end if;
  insert into owner_portal.workspace_members(workspace_id,email,role,status)
  values(p_workspace_id,lower(btrim(p_email)),p_role,p_status)
  on conflict(workspace_id,lower(email)) where email is not null
  do update set role=excluded.role,status=excluded.status
  returning id into v_member_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.member.upserted','workspace_member',v_member_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,
      'email',lower(btrim(p_email)),'role',p_role,'status',p_status));
  return jsonb_build_object('member_id',v_member_id,'email',lower(btrim(p_email)),'role',p_role,'status',p_status);
end; $$;

create or replace function owner_portal.register_workspace_product_mapping(
  p_workspace_id uuid, p_product_key text, p_external_tenant_ref text,
  p_external_workspace_ref text, p_actor_user_id uuid, p_request_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_mapping_id uuid; v_business_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from owner_portal.portal_profiles pp
    where pp.user_id=p_actor_user_id and pp.role='owner' and pp.status='active'
  ) then raise exception 'Active portal owner access is required' using errcode='42501'; end if;
  if p_request_id is null or p_workspace_id is null or p_product_key is null or length(btrim(p_product_key))=0 then
    raise exception 'Workspace and product are required' using errcode='22023';
  end if;
  if p_external_tenant_ref is not null and length(p_external_tenant_ref)>255
     or p_external_workspace_ref is not null and length(p_external_workspace_ref)>255 then
    raise exception 'External references must be 255 characters or fewer' using errcode='22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode='P0002'; end if;
  if not exists(select 1 from owner_portal.business_products bp
    where bp.product_key=p_product_key and bp.status in ('active','development')) then
    raise exception 'Product is not connectable' using errcode='22023';
  end if;
  insert into owner_portal.application_mappings(workspace_id,product_key,external_tenant_ref,external_workspace_ref,status)
  values(p_workspace_id,p_product_key,nullif(btrim(p_external_tenant_ref),''),nullif(btrim(p_external_workspace_ref),''),'pending')
  on conflict(workspace_id,product_key) do update set
    external_tenant_ref=excluded.external_tenant_ref,
    external_workspace_ref=excluded.external_workspace_ref,
    status='pending',updated_at=now()
  returning id into v_mapping_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.product_mapping.registered','application_mapping',v_mapping_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,'product_key',p_product_key));
  return jsonb_build_object('mapping_id',v_mapping_id,'product_key',p_product_key,'status','pending');
end; $$;

revoke all on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

create or replace function public.set_workspace_module_enabled(
 p_workspace_id uuid,p_module_key text,p_enabled boolean,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_module_enabled(p_workspace_id,p_module_key,p_enabled,p_actor_user_id,p_request_id); $$;
create or replace function public.set_workspace_member(
 p_workspace_id uuid,p_email text,p_role text,p_status text,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_member(p_workspace_id,p_email,p_role,p_status,p_actor_user_id,p_request_id); $$;
create or replace function public.register_workspace_product_mapping(
 p_workspace_id uuid,p_product_key text,p_external_tenant_ref text,p_external_workspace_ref text,
 p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.register_workspace_product_mapping(p_workspace_id,p_product_key,p_external_tenant_ref,p_external_workspace_ref,p_actor_user_id,p_request_id); $$;

revoke all on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

     or p_role is null or p_role not in ('admin','manager','staff','cashier','viewer')
     or p_status is null or p_status not in ('invited','active','disabled') then
    raise exception 'Valid email, non-owner role and member status are required' using errcode = '22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode = 'P0002'; end if;
  insert into owner_portal.workspace_members(workspace_id,email,role,status)
  values(p_workspace_id,lower(btrim(p_email)),p_role,p_status)
  on conflict(workspace_id,lower(email)) where email is not null
  do update set role=excluded.role,status=excluded.status
  returning id into v_member_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.member.upserted','workspace_member',v_member_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,
      'email',lower(btrim(p_email)),'role',p_role,'status',p_status));
  return jsonb_build_object('member_id',v_member_id,'email',lower(btrim(p_email)),'role',p_role,'status',p_status);
end; $$;

create or replace function owner_portal.register_workspace_product_mapping(
  p_workspace_id uuid, p_product_key text, p_external_tenant_ref text,
  p_external_workspace_ref text, p_actor_user_id uuid, p_request_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare v_mapping_id uuid; v_business_id uuid;
begin
  if p_actor_user_id is null or not exists (
    select 1 from owner_portal.portal_profiles pp
    where pp.user_id=p_actor_user_id and pp.role='owner' and pp.status='active'
  ) then raise exception 'Active portal owner access is required' using errcode='42501'; end if;
  if p_workspace_id is null or p_product_key is null or length(btrim(p_product_key))=0 then
    raise exception 'Workspace and product are required' using errcode='22023';
  end if;
  if p_external_tenant_ref is not null and length(p_external_tenant_ref)>255
     or p_external_workspace_ref is not null and length(p_external_workspace_ref)>255 then
    raise exception 'External references must be 255 characters or fewer' using errcode='22023';
  end if;
  select bw.business_id into v_business_id from owner_portal.business_workspaces bw
  where bw.id=p_workspace_id and bw.status='active';
  if v_business_id is null then raise exception 'Active workspace not found' using errcode='P0002'; end if;
  if not exists(select 1 from owner_portal.business_products bp
    where bp.product_key=p_product_key and bp.status in ('active','development')) then
    raise exception 'Product is not connectable' using errcode='22023';
  end if;
  insert into owner_portal.application_mappings(workspace_id,product_key,external_tenant_ref,external_workspace_ref,status)
  values(p_workspace_id,p_product_key,nullif(btrim(p_external_tenant_ref),''),nullif(btrim(p_external_workspace_ref),''),'pending')
  on conflict(workspace_id,product_key) do update set
    external_tenant_ref=excluded.external_tenant_ref,
    external_workspace_ref=excluded.external_workspace_ref,
    status='pending',updated_at=now()
  returning id into v_mapping_id;
  insert into owner_portal.portal_audit_events(actor_user_id,action,target_type,target_ref,outcome,request_id,metadata)
  values(p_actor_user_id,'workspace.product_mapping.registered','application_mapping',v_mapping_id::text,'success',
    p_request_id::text,jsonb_build_object('business_id',v_business_id,'workspace_id',p_workspace_id,'product_key',p_product_key));
  return jsonb_build_object('mapping_id',v_mapping_id,'product_key',p_product_key,'status','pending');
end; $$;

revoke all on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function owner_portal.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 owner_portal.set_workspace_member(uuid,text,text,text,uuid,uuid),
 owner_portal.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

create or replace function public.set_workspace_module_enabled(
 p_workspace_id uuid,p_module_key text,p_enabled boolean,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_module_enabled(p_workspace_id,p_module_key,p_enabled,p_actor_user_id,p_request_id); $$;
create or replace function public.set_workspace_member(
 p_workspace_id uuid,p_email text,p_role text,p_status text,p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.set_workspace_member(p_workspace_id,p_email,p_role,p_status,p_actor_user_id,p_request_id); $$;
create or replace function public.register_workspace_product_mapping(
 p_workspace_id uuid,p_product_key text,p_external_tenant_ref text,p_external_workspace_ref text,
 p_actor_user_id uuid,p_request_id uuid
) returns jsonb language sql security definer set search_path=''
as $$ select owner_portal.register_workspace_product_mapping(p_workspace_id,p_product_key,p_external_tenant_ref,p_external_workspace_ref,p_actor_user_id,p_request_id); $$;

revoke all on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid)
 from public,anon,authenticated;
grant execute on function public.set_workspace_module_enabled(uuid,text,boolean,uuid,uuid),
 public.set_workspace_member(uuid,text,text,text,uuid,uuid),
 public.register_workspace_product_mapping(uuid,text,text,text,uuid,uuid) to service_role;

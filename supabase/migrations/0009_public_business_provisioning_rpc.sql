-- PostgREST entry point for the private owner_portal provisioning routine.
-- The wrapper lives in the exposed public schema; the implementation and data
-- remain in owner_portal. Execution is restricted to the server service role.
create or replace function public.register_business_workspace(
  p_business_name text,
  p_template_key text,
  p_actor_user_id uuid,
  p_request_id uuid
)
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select owner_portal.register_business_workspace(
    p_business_name,
    p_template_key,
    p_actor_user_id,
    p_request_id
  );
$$;

revoke all on function public.register_business_workspace(text, text, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.register_business_workspace(text, text, uuid, uuid)
  to service_role;

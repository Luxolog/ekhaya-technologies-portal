-- Constrained browser read path for the Owner Portal.
-- The owner_portal schema itself is not exposed through PostgREST.
create or replace view public.portal_owner_profile
with (security_invoker = true)
as
select user_id, role, status, display_name, created_at, updated_at
from owner_portal.portal_profiles;

revoke all on public.portal_owner_profile from public, anon;
grant select on public.portal_owner_profile to authenticated;

drop policy if exists "deny browser access to portal audit" on owner_portal.portal_audit_events;
create policy "deny browser access to portal audit"
on owner_portal.portal_audit_events for all
to anon, authenticated
using (false)
with check (false);

drop policy if exists "deny browser access to portal integrations" on owner_portal.portal_integrations;
create policy "deny browser access to portal integrations"
on owner_portal.portal_integrations for all
to anon, authenticated
using (false)
with check (false);

drop policy if exists "deny browser access to portal account links" on owner_portal.portal_account_links;
create policy "deny browser access to portal account links"
on owner_portal.portal_account_links for all
to anon, authenticated
using (false)
with check (false);

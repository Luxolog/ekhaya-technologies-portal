-- Server-only insert path for audit events.
-- The underlying owner_portal schema remains unexposed to browser roles.
create or replace view public.portal_audit_events
with (security_invoker = true)
as
select id, actor_user_id, action, target_type, target_ref, outcome, request_id, metadata, created_at
from owner_portal.portal_audit_events;

revoke all on public.portal_audit_events from public, anon, authenticated;
grant select, insert on public.portal_audit_events to service_role;

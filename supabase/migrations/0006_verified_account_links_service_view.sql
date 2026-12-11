-- Expose only proof-verified active account links to the server-side owner portal.
-- The private owner_portal schema remains unexposed to browser roles.
create or replace view public.portal_verified_account_links
with (security_invoker = true)
as
select id, portal_user_id, product_key, external_subject_ref,
       proof_verified_at, linked_at
from owner_portal.portal_account_links
where status = 'active'
  and proof_verified_at is not null;

revoke all on public.portal_verified_account_links from public, anon, authenticated;
grant select on public.portal_verified_account_links to service_role;

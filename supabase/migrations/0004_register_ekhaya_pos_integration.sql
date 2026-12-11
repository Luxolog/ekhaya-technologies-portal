-- Register Ekhaya POS as an independently monitored product.
alter table owner_portal.portal_integrations
  drop constraint if exists portal_integrations_product_key_check;
alter table owner_portal.portal_integrations
  add constraint portal_integrations_product_key_check
  check (product_key in ('ekhaya_hub','price_checker','ekhaya_pos'));
insert into owner_portal.portal_integrations(product_key,display_name,status)
values ('ekhaya_pos','Ekhaya POS','not_configured')
on conflict (product_key) do update
set display_name=excluded.display_name,updated_at=now();

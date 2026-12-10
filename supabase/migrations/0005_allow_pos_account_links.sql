-- Permit proof-verified Ekhaya POS identities in the master account-link registry.
-- Apply after 0004_register_ekhaya_pos_integration.sql.
alter table owner_portal.portal_account_links
  drop constraint if exists portal_account_links_product_key_check;

alter table owner_portal.portal_account_links
  add constraint portal_account_links_product_key_check
  check (product_key in ('ekhaya_hub', 'price_checker', 'ekhaya_pos'));

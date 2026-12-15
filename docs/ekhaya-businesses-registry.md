# Ekhaya Businesses Registry Foundation

## Purpose
The Owner Portal is the central control plane. It owns the business registry, workspace registry, industry template catalogue, module catalogue, workspace module activation and product-to-workspace mappings. Product applications retain their own operational records and transaction ledgers.

## Registry entities
- `business_products`: known Ekhaya product endpoints and lifecycle state.
- `industry_templates`: reusable starting configurations for an industry.
- `module_catalog`: reusable business capabilities with an owning product.
- `businesses`: central customer/business identity and lifecycle.
- `business_workspaces`: one central workspace per registered business.
- `workspace_members`: workspace roles and invitation/activation state.
- `workspace_modules`: enabled modules and workspace-specific configuration.
- `application_mappings`: explicit mapping to a product tenant/workspace identifier.

## Security
All registry tables have RLS enabled and no browser grants or policies. Only the service role can access them. The API and server-rendered page first call `requirePortalOwner()`. The service role remains server-only. Do not add browser-side direct access to these tables.

The provisioning entry point is a restricted function in the exposed `public` schema. It delegates to the implementation in the private `owner_portal` schema. Both functions revoke execution from `public`, `anon` and `authenticated`, and grant execution only to `service_role`. The implementation independently verifies that the supplied actor has an active owner profile.

## Atomic onboarding behavior
The owner-only registry API validates the request and calls `public.register_business_workspace`. The database performs the entire operation in one transaction:
1. Verify the actor is an active portal owner.
2. Validate the business name and active industry template.
3. Verify every default module exists and is available.
4. Create the business and workspace.
5. Activate the template's default modules.
6. Add the authenticated owner as the initial workspace owner.
7. Activate the workspace and write the audit event.

Any failure aborts the transaction, so no partial business, workspace, module, membership or audit records are committed. The API no longer attempts compensating deletes. Each request receives a unique audit request identifier.

## Module ownership and product boundaries
- Hub owns business-facing bookings, calendar, online storefront, quotations and inventory-management capabilities.
- POS remains a separate product for cashier workflows and point-of-sale execution. It retains its own sales and stock transaction source of truth.
- Elevate owns marketing and business-intelligence capabilities.
- Coki remains on Neon; this registry does not migrate its database or operational records.
- Central registry mappings identify integrations; they do not merge product databases or write to product ledgers.

## Initial templates
- Retail: inventory and POS.
- Restaurant: inventory, POS, bookings and calendar.
- Cleaning services: bookings, calendar, inventory and POS.
- Driving school: Test Builder and calendar.
- Online store: storefront, inventory and quotations.

## Verification required before database application
- Confirm the exact intended Supabase project for the portal migration chain. Migration 0001 currently names project `itxxnhcjjiynrmivexcb`; the candidate `bbhuplohlpxhyqvoiwel` has no application migrations or tables and must not be assumed to be the target.
- Apply migrations 0001-0009 only to a verified, explicitly approved isolated environment.
- Test successful registration, invalid template, unavailable module, non-owner actor, duplicate submissions and transaction rollback.
- Verify workspace membership and module isolation with multiple test tenants.
- Confirm no product operational tables or payment ledgers are modified.

## Important boundaries
- This migration chain is a checked-in proposal. It has not been applied to any Supabase project by this work.
- No deployment, domain change, merge or production database change is authorized by this work.

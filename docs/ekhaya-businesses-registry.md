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

## Onboarding behavior
The owner-only registry API validates the selected active template, creates the business and workspace, enables the template's default modules, adds the authenticated owner as the initial workspace owner, and writes an audit event. If workspace or module activation fails, it removes the incomplete business record.

## Initial templates
- Retail: inventory and POS.
- Restaurant: inventory, POS, bookings and calendar.
- Cleaning services: bookings, calendar, inventory and POS.
- Driving school: Test Builder and calendar.
- Online store: storefront, inventory and quotations.

## Important boundaries
- Bookings and inventory are Hub business capabilities; Elevate remains marketing and intelligence.
- POS is a separate operational product and remains the source of truth for its sales and stock transactions.
- Coki remains on Neon; this registry does not migrate its database.
- This migration is only a checked-in proposal. It has not been applied to any Supabase project.
- No deployment, domain change, merge or production database change is authorized by this work.

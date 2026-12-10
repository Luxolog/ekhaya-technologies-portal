# Live Integration Readiness Snapshot

Verification date: 10 December 2026

This document records a read-only inspection of the connected Vercel and Supabase account state. It is not permission to change production settings or deploy.

## Owner Portal hosting

- The Vercel project `ekhaya-technologies-portal` exists.
- It is not live: no latest deployment is recorded.
- It has no domains and no environment variables configured.
- It is not present in the Vercel Git-linked project list for the Owner Portal repository.
- Production and preview integration cannot be tested until the project is linked/configured and an approved deployment is made.

## Existing domain routing

- `ekhayatech.co.za` and `www.ekhayatech.co.za` are attached to the existing `ekhaya-commerce-platform` Vercel project.
- `pricechecker.ekhayatech.co.za` is attached to that same project.
- `hub.ekhayatech.co.za` is attached to the Ekhaya Hub project.
- The POS project currently has only its Vercel application domains; it has no custom `pos.ekhayatech.co.za` domain. Its latest deployment is ready but is not marked as a production target.
- Hub has a ready production-target deployment and the `hub.ekhayatech.co.za` domain, but the owner integration migrations and secret are absent.
- No domain or deployment is attached to the Owner Portal project.

Do not move or reassign domains as part of development verification.

## Source-database migration gaps

The Hub production Supabase database has none of the Owner Portal tables or RPCs required by the signed endpoints. The development branch contains these unapplied migrations:

- `20261210190000_owner_portal_api_nonce_guard.sql`
- `20261210210000_owner_portal_store_product_counts.sql`
- `20261210220000_owner_portal_merchant_pagination.sql`
- `20261210230000_owner_portal_admin_actions.sql`
- `20261210240000_owner_portal_operational_summary.sql`
- `20261210310000_owner_portal_activity_events.sql`

The missing Hub objects include `owner_portal_api_nonces`, `owner_portal_store_product_counts`, `owner_portal_admin_actions`, `owner_portal_activity_events`, and RPCs `owner_portal_merchant_page` and `owner_portal_operational_summary`. Hub's clean local migration/regression workflow passes, but these migrations have not been applied to the live Hub database.

The POS Neon production branch is `main`. It has the businesses, sales, inventory-movement and subscription-event tables, but `owner_portal_api_nonces` is absent. POS migration `database/migrations/0011_owner_portal_api_nonces.sql` is present on development and passes the isolated CI migration suite; it is not applied to production. The live POS source tables currently contain zero business, sale, inventory-movement and subscription-event records.

Do not run these migrations against production as part of development verification. They require an explicit production database-change approval and a controlled maintenance/check procedure.

## Missing production integration configuration

The Owner Portal Vercel project currently has no environment variables. The Hub and POS production environment variable inventories do not include `EKHAYA_OWNER_PORTAL_API_SECRET`. The Owner Portal needs server-only URLs and matching HMAC secrets for Hub and POS before either signed endpoint can be called from the live dashboard.

Required Owner Portal variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `EKHAYA_HUB_SUMMARY_URL`
- `EKHAYA_HUB_MERCHANTS_URL`
- `EKHAYA_HUB_STORES_URL`
- `EKHAYA_HUB_ACTIVITY_URL`
- `EKHAYA_HUB_INTEGRATION_SECRET`
- `EKHAYA_POS_SUMMARY_URL`
- `EKHAYA_POS_BUSINESSES_URL`
- `EKHAYA_POS_ACTIVITY_URL`
- `EKHAYA_POS_INTEGRATION_SECRET`

The corresponding Hub and POS projects must each have `EKHAYA_OWNER_PORTAL_API_SECRET` configured with the matching product-specific shared secret. Never expose these secrets through `NEXT_PUBLIC_` variables.

## Owner Portal database state

The existing `ekhaya-commerce-platform` Supabase project is healthy. Its `owner_portal` schema contains portal profiles, audit events, integration records and account-link records.

At the time of inspection:

- Hub and Price Checker integration records are both `not_configured`.
- No POS integration record exists.
- No verified cross-product account links exist.
- Migrations 0001–0003 are recorded as applied.
- Migrations 0004 (register POS integration), 0005 (allow POS account links) and 0006 (restricted verified-account view) are not recorded as applied.
- The live account-link product constraint currently permits Hub and Price Checker only.

Apply migrations 0004, 0005 and 0006 to the intended environment only after the release owner explicitly approves the database change. Do not apply them as part of this development task.

## Data and privacy boundaries

- Price Checker owner metrics are read from the existing Price Checker tables in the same Supabase project.
- The group activity feed reads only safe event metadata and aggregate API usage; it does not expose search terms, raw webhook payloads, credentials or customer payment details.
- Hub and POS remain separate source systems.
- Cross-product account linking must require proof of control of both accounts. Email or display-name matching is not proof.


## Source-control reconciliation

The Owner Portal feature branch remains ahead of `main` and two commits behind it. The two commits on `main` add and then remove migration `0003_owner_portal_server_audit_view.sql`. The connected live Supabase database has that migration recorded as applied, and the current server code uses its restricted service-role-only public audit view. Do not merge or rebase the feature branch blindly; preserve the applied migration history and reconcile this intentional difference first.

## Development verification

- Owner Portal CI: type-check, lint and production build.
- Hub CI: type-check, unit tests and production build.
- Hub local migration/regression workflow: clean local database migration and regression suite.
- POS CI: clean PostgreSQL migrations, migration repeatability, product/inventory acceptance, type-check, lint, unit tests, build and signed owner-activity API acceptance.

A successful development CI run does not prove live credentials, production migrations, DNS routing or end-to-end production connectivity.

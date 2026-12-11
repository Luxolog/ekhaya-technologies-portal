# Product Integration Contracts

This document records the development integration contracts verified in the Hub, POS and Owner Portal repositories. A passing code test does not prove that production environment variables, secrets, or database migrations are configured.

## Shared authentication contract

Hub and POS owner endpoints are read-only server-to-server GET routes. The portal stores each shared secret only in server environment variables:

- Portal → Hub: `EKHAYA_HUB_INTEGRATION_SECRET`; Hub source: `EKHAYA_OWNER_PORTAL_API_SECRET`.
- Portal → POS: `EKHAYA_POS_INTEGRATION_SECRET`; POS source: `EKHAYA_OWNER_PORTAL_API_SECRET`.

The value configured on each side must match. Requests include:

- `x-ekhaya-timestamp`: Unix timestamp in seconds.
- `x-ekhaya-nonce`: unique request nonce.
- `x-ekhaya-signature`: HMAC-SHA256 hex digest.

The signed message is `timestamp.nonce.GET.path` for requests without query parameters and `timestamp.nonce.GET.path?query` when query parameters are present. Endpoints reject timestamps outside a five-minute window, validate the signature, and persist nonces to prevent replay. Nonces expire after five minutes. Credentials must never use a `NEXT_PUBLIC_` variable.

## Ekhaya Hub

Development routes in `Luxolog/Ekhaya-ecommerce-`:

- `GET /api/platform/owner-summary/v1` — aggregate merchant, store, product, subscription and payment-summary metrics.
- `GET /api/platform/owner-merchants/v1` — paginated merchant directory with associated stores and subscription context.
- `GET /api/platform/owner-stores/v1` — paginated store directory with product counts and domain status.
- `GET /api/platform/owner-activity/v1` — paginated, filterable activity events and aggregate activity metrics.

Portal server variables:

- `EKHAYA_HUB_SUMMARY_URL`
- `EKHAYA_HUB_MERCHANTS_URL`
- `EKHAYA_HUB_STORES_URL`
- `EKHAYA_HUB_ACTIVITY_URL`
- `EKHAYA_HUB_INTEGRATION_SECRET`

Only authorized owner summaries and the explicitly scoped directory/activity fields are returned. No Hub customer payment details or secrets are exposed to the browser.

## Ekhaya POS

Development routes in `Luxolog/Ekhaya-POS`:

- `GET /api/platform/owner-summary/v1` — aggregate business, product, stock, paid-sale and subscription metrics.
- `GET /api/platform/owner-businesses/v1` — paginated business directory with owner and aggregate sales context.
- `GET /api/platform/owner-activity/v1` — recent business, sale, inventory and subscription events without customer payment details or webhook payloads.

Portal server variables:

- `EKHAYA_POS_SUMMARY_URL`
- `EKHAYA_POS_BUSINESSES_URL`
- `EKHAYA_POS_ACTIVITY_URL`
- `EKHAYA_POS_INTEGRATION_SECRET`

Replay protection uses the POS database migration `database/migrations/0011_owner_portal_api_nonces.sql`. POS sale totals are merchant-recorded customer sales; they are not Ekhaya Technologies subscription revenue and must not be combined with platform subscription income.

## Ekhaya Price Checker

Price Checker currently uses a server-side, read-only Supabase admin client against the existing `ekhaya-commerce-platform` project. No separate Price Checker owner API endpoint is assumed.

The core owner summary reads only the Price Checker seller, subscription, marketplace and usage tables. The separate partner overview also reads the live partner and credit tables verified in the connected database:

- `profiles`
- `subscriptions`
- `marketplace_connections`
- `user_daily_usage`
- `api_usage_ledger`

Partner oversight reads `partner_programs`, `partner_referrals`, `partner_commission_ledger`, `partner_monthly_statements` and `search_credit_allocations`. These tables were confirmed in the live database. However, the checked-in Price Checker migration directory contains only a subset of the 59 migrations recorded in the live database. Restore the missing migration source files before provisioning a fresh Price Checker environment; do not infer that the live schema is reproducible from the checked-in migration folder alone.

Portal variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

The portal's own records remain isolated in the `owner_portal` schema of this project.

## Data boundaries and release criteria

- Product systems remain the source of truth for their users, merchants, businesses, transactions, subscriptions and payments.
- The portal is read-only against Hub and POS. It does not merge independent transaction or payment ledgers.
- Account linking requires proof of control of both accounts; matching email addresses alone is insufficient. The owner directory displays only active links with a recorded proof-verification timestamp. POS account-link support requires portal migration `0005_allow_pos_account_links.sql` after migration 0004. The directory reads only the restricted service-role view from migration `0006_verified_account_links_service_view.sql`; the private `owner_portal` schema is not exposed to browser roles.
- Production-connected status requires configured production URLs and secrets, verified applied migrations in the target databases, and end-to-end requests against real source data.
- CI success proves only the checks executed by that workflow. It does not establish production connectivity, production migration state, or deployment readiness.

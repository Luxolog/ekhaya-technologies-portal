# Elevate subscription oversight — Owner Portal configuration

The master Owner Portal reads Elevate subscription records through a signed server-to-server endpoint. The browser never receives the Elevate database URL or the integration secret.

## Owner Portal environment

Configure these server-side variables in the Owner Portal hosting project:

- `EKHAYA_ELEVATE_SUBSCRIPTIONS_LOOKUP_URL`: absolute URL of the Elevate owner subscriptions endpoint, ending in `/api/integrations/owner/subscriptions`.
- `EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET`: high-entropy secret shared only with the Elevate application.

The secret must match Elevate's `EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET`. Never use a `NEXT_PUBLIC_*` variable and never commit the secret.

## Elevate environment

Elevate must have:

- `ELEVATE_DATABASE_URL`: its dedicated Neon database connection.
- `EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET`: the same high-entropy secret configured in the Owner Portal.

## Database release order

Apply the Elevate migrations to the dedicated Elevate database in order:

1. `0017_elevate_modular_subscriptions.sql`
2. `0018_elevate_three_module_catalogue.sql`
3. `0019_elevate_owner_access_overrides.sql`

Validate them on an isolated Neon branch first. Do not apply these migrations to Hub or Price Checker databases.

## Authorization and audit

The Owner Portal endpoint requires the existing active `portal_owner_profile` owner. It signs every request with a timestamp and unique nonce. Elevate validates the HMAC signature, timestamp window and one-time nonce before returning customer records or applying an access hold.

Owner suspension and restoration are limited to Elevate. Each action requires a reason and is recorded in `elevate_subscription_events`. It does not change Hub, POS or Price Checker subscriptions.

## Current release limitations

This integration does not activate checkout, confirm payments, create recurring billing or alter legacy customer prices. Those workflows remain blocked until a payment provider is approved and credentials are verified. Existing legacy customer commitments must be reconciled before any migration of customer entitlements.

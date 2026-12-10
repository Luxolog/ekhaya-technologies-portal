# Product Integration Contracts

These contracts describe the current server-to-server integrations implemented in the Hub and Owner Portal repositories. They are not a public browser API.

## Shared authentication

Hub and Owner Portal requests use the same high-entropy secret stored only in server environments:

- Hub: `EKHAYA_OWNER_PORTAL_API_SECRET`
- Owner Portal: `EKHAYA_OWNER_INTEGRATION_SECRET`

The secret must never be exposed to browser code or committed to the repository.

GET requests use:

`HMAC-SHA256(secret, timestamp + "." + nonce + ".GET." + pathnameAndQuery)`

POST owner actions use:

`HMAC-SHA256(secret, timestamp + "." + nonce + ".POST." + pathname + "." + SHA256(rawRequestBody))`

Headers:

- `x-ekhaya-timestamp`: Unix timestamp in seconds.
- `x-ekhaya-nonce`: unique request nonce.
- `x-ekhaya-signature`: lowercase hexadecimal HMAC-SHA256 signature.

The Hub rejects invalid signatures, timestamps outside the five-minute window, malformed nonces and replayed nonces. Nonces are stored server-side and expired entries are cleaned up during requests. Missing secrets fail closed with HTTP 503.

## Ekhaya Hub summary

Implemented endpoint: `GET /api/platform/owner-summary/v1`

Returns aggregate Hub operational metrics only. It does not expose customer records, payment provider payloads or credentials.

## Ekhaya Hub merchant directory

Implemented endpoint: `GET /api/platform/owner-merchants/v1`

Signed query parameters:

- `page`: one-based page number.
- `pageSize`: requested page size, capped by Hub at 100.
- `q`: merchant name, email or merchant ID search.
- `status`: `active` or `suspended`.
- `plan`: `free`, `growth`, `business` or `scale`.
- `merchantId`: optional exact merchant lookup for the profile page.

The Hub database function performs the search, filters, count and stable ordering before pagination. The response includes `totalCount`, `page`, `pageSize` and the selected merchant records. Query parameters are part of the HMAC canonical request; they cannot be changed without invalidating the signature.

The endpoint returns only the owner oversight fields required by the portal: merchant identity and verification status, account state, store/domain status, product counts, subscription history and payment status/amount/provider. Provider payloads and transaction secrets are excluded.

## Ekhaya Hub controlled owner actions

Implemented endpoint: `POST /api/platform/owner-actions/v1`

The portal server first authenticates the current session and checks the active Owner role. It then sends a signed request to Hub. The browser never receives the shared secret.

Supported actions:

- `merchant.suspend`
- `merchant.reactivate`
- `store.unpublish`
- `store.restore`

Every action requires the merchant ID, owner actor ID, unique request ID and a reason of 10–1,000 characters. Store actions also require a store ID, and Hub verifies that the store belongs to the specified merchant.

Hub records each request in the private `owner_portal_admin_actions` table with actor, action, target, reason, previous state, new state, outcome and timestamps. Request IDs are unique. The portal also writes a corresponding `portal_audit_events` record. Browser roles have no access to the Hub action audit table.

Merchant suspension uses Supabase Auth ban controls; reactivation removes the ban. Store unpublishing moves a published store to draft. Restoration uses the previous state recorded by the last successful owner unpublish action.

These controls must remain unavailable until the shared secret is configured in both server environments and the integration has passed end-to-end testing.

## Price Checker and Partners

Price Checker seller records, subscriptions, daily usage and partner programme/referral records remain in the existing Price Checker Supabase project. They are not merged with Hub merchants or the Owner Portal identity tables.

## Security requirements

- Keep all service-role and shared HMAC secrets server-side.
- Never expose Hub database credentials to the Owner Portal browser.
- Never trust client-supplied actor identity; the portal derives it from the authenticated Owner session.
- Validate ownership of every store action against the merchant ID.
- Require a reason and confirmation for every owner mutation.
- Reject duplicate request IDs and replayed nonces.
- Do not activate routing from DNS verification alone; SSL must also be active.
- Do not introduce OTP or an additional infrastructure dependency without a demonstrated requirement.

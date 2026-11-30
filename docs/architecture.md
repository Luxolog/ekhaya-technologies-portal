# Owner Portal Architecture

## System boundary

The Ekhaya Technologies Owner Portal is a control-plane application. It is not a replacement storefront, merchant console, or seller workspace.

Products remain independently deployable:
- Ekhaya Hub: its own application, Supabase project, authentication and merchant billing.
- Ekhaya Price Checker: its own application, Supabase project, authentication, search credits and subscriptions.
- Owner Portal: its own application, authentication, database and platform administration boundary.

## Data flow

Browser -> Portal server -> Portal database
                         -> Hub summary API (server-to-server)
                         -> Price Checker summary API (server-to-server)

The browser never receives product API secrets. Product summaries should be fetched server-side and normalized into portal-owned read models only where necessary. Avoid copying personal or transactional records.

## Read-only first release

Allowed summaries:
- Product integration health and last successful sync.
- Aggregate counts and statuses.
- Subscription plan/status counts, without payment instrument details.
- High-level activity totals.

Not allowed in first release:
- Merchant or seller suspension/reactivation.
- Product role changes.
- Subscription edits/cancellations.
- Refunds, payment capture or payment mutation.
- Viewing raw customer, order, search query or payment data.

## Account linking

A link must be initiated while authenticated in each product and completed with short-lived, single-use proof. Email matching is not sufficient. Store only opaque subject identifiers, product name, link status, timestamps and consent/audit metadata. Provide unlink and recovery paths.

## Authorization

Use deny-by-default server-side access checks. Start with a single owner role and keep future support roles least-privileged. Never rely on hiding UI elements as access control.

## Audit trail

Record actor, action, target type/id, timestamp, request/correlation id and outcome. Do not store secrets or full sensitive payloads in audit records.

## Reliability

Each integration must fail independently. A product outage must not prevent the portal shell or other product summaries from loading. Show data freshness and error state explicitly; never present stale data as live.

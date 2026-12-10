# Owner Portal Architecture

## System boundary

The Ekhaya Technologies Owner Portal is a control-plane application. It is not a replacement storefront, merchant console, or seller workspace.

- Ekhaya Hub remains an independent product with its own application and Supabase project.
- Ekhaya Price Checker remains an independent product in the existing `ekhaya-commerce-platform` Supabase project.
- The Owner Portal is a separate application and Vercel project. It reuses the Price Checker project's Supabase Auth service and adds portal-owned tables in the isolated `owner_portal` schema.

The portal schema is a logical security boundary, not a new Supabase project. Price Checker tables and policies remain unchanged.

## Data flow

Browser -> Portal server -> existing Supabase Auth
                         -> owner_portal schema
                         -> Price Checker read-only summaries (server-side)
                         -> Hub summary, merchant, store and activity APIs (signed server-to-server)
                         -> POS read-only summary and business APIs (signed server-to-server)

The browser never receives product API secrets or service-role credentials. Hub is accessed only through a narrowly scoped server-to-server API. Price Checker summaries may be queried server-side from the same Supabase project after portal-owner authorization.

## Identity and authorization

- Authenticate through the existing Supabase Auth project.
- Authorize portal access only through `owner_portal.portal_profiles`.
- Never infer portal ownership from Price Checker `public.profiles`, `partner_owner_access`, partner roles, seller roles, email equality or user-editable metadata.
- Public self-registration is disabled. The initial owner profile is provisioned through a controlled server/database-admin process.
- Every privileged route must call the server-side owner guard.

## Data separation

- Hub merchants, stores, products, subscriptions and merchant payments remain in the Hub project.
- Price Checker sellers, subscriptions, usage and credits remain in existing Price Checker tables.
- Partners and referrals remain in the existing partner tables.
- Portal roles, portal audit events, integration health and account-link metadata live in `owner_portal`.
- Never merge these entities or their payment/subscription records.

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

## Audit trail

Record actor, action, target type/id, timestamp, request/correlation id and outcome. Do not store secrets or full sensitive payloads in audit records.

## Reliability

Each integration must fail independently. A product outage must not prevent the portal shell or other product summaries from loading. Show data freshness and error state explicitly; never present stale data as live.

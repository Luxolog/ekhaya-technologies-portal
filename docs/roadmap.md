# Implementation Roadmap

## Phase 0 — Shared-project foundation
- Keep the Owner Portal application in its own repository and Vercel project.
- Reuse the existing `ekhaya-commerce-platform` Supabase project.
- Add an isolated `owner_portal` schema for portal-owned records only.
- Use the existing Supabase Auth service, with a distinct portal owner-role table.
- Add server-side owner authorization and portal audit model.
- Do not alter existing Price Checker, Seller, Partner or Hub data.

## Phase 1 — Read-only product oversight
- Price Checker summary adapter using server-side, owner-authorized queries.
- Hub summary adapter through a scoped Hub API.
- Overview metrics with source and freshness indicators.
- Per-product error isolation and retry controls.
- Separate Seller, Partner and Hub Merchant sections.

## Phase 2 — Account linking
- Proof-of-control linking flow for both products.
- Scoped, short-lived, single-use link tokens.
- Unlink, revocation and recovery.
- Account-link audit history.

## Phase 3 — Platform subscription oversight
- Portal-level Ekhaya Technologies subscription plans and billing summary.
- Keep platform subscription revenue separate from Hub merchant payments and Price Checker customer payments.
- No payment mutations until a separate review and explicit approval.

## Phase 4 — Operational controls
- Consider carefully scoped actions only after security review and explicit approval.
- Require confirmation, reason capture, audit event and rollback/recovery design for every mutation.

## Acceptance criteria
- Portal has a separate application and deployment, but reuses the existing Supabase project.
- Portal-owned data is isolated in `owner_portal`.
- Owner-only server authorization is tested.
- No product credentials or service-role keys are exposed to the browser.
- Hub data is accessed only through a scoped server-to-server interface.
- Failure of one integration does not break the other.
- Displayed metrics carry source and last-updated metadata.
- Audit records are created for authentication, account linking and administration events.

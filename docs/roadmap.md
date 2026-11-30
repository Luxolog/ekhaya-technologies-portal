# Implementation Roadmap

## Phase 0 — Foundation
- Separate repository, deployment and database.
- Application shell, navigation and responsive owner dashboard.
- Authentication and server-side owner authorization.
- Audit event model and secure configuration.
- Product integration contracts and health status.

## Phase 1 — Read-only product oversight
- Hub summary adapter.
- Price Checker summary adapter.
- Overview metrics with freshness indicators.
- Per-product error isolation and retry controls.

## Phase 2 — Account linking
- Proof-of-control linking flow for both products.
- Scoped, short-lived, single-use link tokens.
- Unlink, revocation and recovery.
- Account-link audit history.

## Phase 3 — Platform subscription oversight
- Portal-level Ekhaya Technologies subscription plans and billing summary.
- Keep platform subscription revenue separate from Hub merchant payments and Price Checker payments.
- No payment mutations until a separate review and explicit approval.

## Phase 4 — Operational controls
- Consider carefully scoped actions only after security review and explicit approval.
- Require confirmation, reason capture, audit event and rollback/recovery design for every mutation.

## Acceptance criteria
- Portal has separate production resources and deployment.
- Owner-only server authorization is tested.
- No product database is directly queried from the browser or portal runtime using product credentials.
- Integration secrets are server-only and scoped.
- Failure of one integration does not break the other.
- Displayed metrics carry source and last-updated metadata.
- Audit records are created for authentication, account linking and administration events.

# Ekhaya Businesses — One Platform Architecture

## Product goal

Build one Ekhaya Businesses platform that gives a business owner one business identity, one onboarding journey, one workspace, one owner control centre and a coordinated set of connected Ekhaya products.

The platform connects:

1. **Ekhaya Hub** — online store, website, bookings, calendar, Test Builder, products and inventory-facing workflows.
2. **Ekhaya POS** — retail, restaurant and service point-of-sale, cashier experience, sales and stock execution.
3. **Ekhaya Elevate** — marketing, campaigns, customer growth and business intelligence.
4. **Ekhaya Price Checker** — supplier and marketplace price intelligence.

The central Ekhaya Businesses application owns business registration, workspace identity, industry templates, product/module entitlements, verified product-account mappings, provisioning orchestration, integration health and consolidated owner oversight.

## Architecture rule: one platform, bounded product systems

“One platform” means a unified user and business experience. It does **not** mean forcing all product data into one database.

- The central registry is the source of truth for the Ekhaya business/workspace identity, central membership, industry template, module selection and verified product mappings.
- Hub remains the source of truth for Hub merchants, stores, bookings, products, inventory records and Hub orders.
- POS remains the source of truth for POS businesses, cashier access, sales, stock movements and POS operational events.
- Elevate remains the source of truth for campaigns, marketing workflows, audience activity and its intelligence data.
- Price Checker remains the source of truth for sellers, marketplace connections, supplier/product comparisons, usage and Price Checker subscriptions.
- Each product database remains independent. The central platform consumes only authorized, purpose-built APIs or reporting views. It must not directly join or rewrite product ledgers.
- Cross-product account linking requires verified control of both accounts. Matching email addresses or names alone is insufficient.

## Shared business experience

A business owner should be able to:

1. Register or sign in once to Ekhaya Businesses.
2. Create a business once and select its industry template.
3. Receive one central business/workspace identity.
4. Enable the relevant modules and products for that workspace.
5. Open Hub, POS, Elevate and Price Checker from the same workspace without creating duplicate business identities.
6. See the products available to the business based on workspace entitlements and verified connections.
7. View authorized consolidated business insights in the central owner area.
8. Manage team membership centrally while product-specific roles remain enforced by each product.

A central workspace ID should be passed as a stable external reference to each connected product. Product-local IDs remain valid inside their own systems and are mapped explicitly; do not assume IDs are interchangeable.

## Responsibility boundaries

| Capability | Owning system |
|---|---|
| Business registry and workspace identity | Ekhaya Businesses |
| Industry templates and module catalogue | Ekhaya Businesses |
| Central business membership and product mapping | Ekhaya Businesses |
| Websites, online stores and bookings | Ekhaya Hub |
| Hub product catalogue and booking/inventory workflows | Ekhaya Hub |
| Cashier interface, sales and stock execution | Ekhaya POS |
| Campaigns, marketing and business intelligence | Ekhaya Elevate |
| Marketplace and supplier price intelligence | Ekhaya Price Checker |
| Product-local authentication/session and operational permissions | Each product |
| Cross-product navigation and workspace context | Ekhaya Businesses |
| Consolidated owner reporting | Ekhaya Businesses, via authorized product APIs |

## Integration contract

All product connections must be server-to-server, authenticated, scoped and auditable.

- Prefer signed, read-only reporting endpoints for central dashboards.
- Use explicit idempotent commands for approved cross-product workflows; never use reporting credentials for writes.
- Use HMAC signatures with timestamps, unique nonces, replay protection, bounded timeouts and strict response validation.
- Keep integration secrets server-side only. Never use `NEXT_PUBLIC_` for secrets.
- Return only the minimum fields needed for the central workflow.
- Every response identifies its product and generation time.
- Show `not_configured`, `pending`, `connected`, `degraded` or `error` honestly. A code adapter or registry row alone is not proof of a live connection.
- Record connection checks and administrative actions in the central audit trail without storing credentials or sensitive payloads.

## Current verified implementation boundary (15 December 2026)

The central repository already contains the registry foundation, workspace provisioning and workspace management work on the feature branch. It also contains server-side Hub and POS reporting adapter code and a Price Checker read-only summary adapter.

That is not yet equivalent to four live product connections:

- **Hub:** central signed-request adapters exist. Live connectivity still depends on the correct Hub routes, production database readiness, matching server-side secrets and approved hosting configuration.
- **POS:** central signed-request adapters and reporting contracts exist. The POS source endpoints, nonce/replay protection, production migration and real operational data must be verified before it can be called connected.
- **Elevate:** the central prospect/conversion foundation is not proof of a complete Elevate owner-reporting integration. A dedicated signed reporting contract and source endpoint are still required.
- **Price Checker:** central read-only summary code exists against the Price Checker Supabase project. The intended project identity, server credentials and live query success must be verified before marking it connected.

The central registry currently has no verified product mappings for real business workspaces. Product integration records and adapter configuration must be reconciled with the live source systems before end-to-end acceptance.

## Delivery sequence

### A. Central foundation
- Preserve the existing central registry and workspace-management implementation.
- Verify workspace creation, membership, module entitlements and audit history.
- Add a central product connection inventory with truthful health states.

### B. Product identity handshake
- Define the shared workspace reference and explicit mapping record in every product.
- Implement verified account linking; never auto-link by email.
- Add signed product identity/health endpoints.

### C. Read-only connections
- Complete Hub reporting endpoint and central adapter verification.
- Complete POS reporting endpoints and central adapter verification.
- Implement Elevate reporting endpoint and central adapter.
- Verify Price Checker source project and adapter queries.
- Test unavailable, invalid signature, replay, timeout, malformed payload and partial-outage cases.

### D. Approved cross-product workflows
- Hub booking/order context can be surfaced to POS where the business enables the integration.
- POS sales and stock events can inform Hub inventory only through an explicit, idempotent, audited workflow with conflict handling.
- Elevate can consume authorized Hub/POS business activity for campaigns and intelligence.
- Price Checker insights can be made available to Hub product/supplier workflows through an explicit user action.
- No silent inventory deduction, duplicate order creation, payment duplication or cross-ledger mutation.

### E. Pilot acceptance
- Create one pilot business centrally.
- Verify its central workspace and owner membership.
- Connect each product independently and verify the same workspace reference is mapped in each.
- Confirm role boundaries: owner, manager, staff and cashier; cashier sees POS-only tasks.
- Run representative booking, inventory, POS sale, marketing insight and price-checker workflows.
- Test retries, duplicate events, revoked access and one product being unavailable.
- Confirm central owner dashboard aggregates only authorized, correctly attributed data.

## Release and safety gates

- Development work may continue on the existing feature branch.
- Do not merge, deploy, change domains, change production environment variables, upgrade paid plans or apply permanent production migrations without the required explicit approval.
- Do not replace or rebuild working product systems just to make the architecture look uniform.
- Do not claim pilot readiness until the real end-to-end acceptance checks pass.

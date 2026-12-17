# Ekhaya Technologies Master Owner Portal

The master control centre for the Ekhaya Technologies ecosystem. It provides central owner oversight across current and future products while each product retains its own operational application, data and transaction records.

## Product register

The core ecosystem comprises the following six products. Registration in this list establishes ownership and oversight scope; it does not imply that a product is already connected or that its live metrics are available.

- **Ekhaya K53** — K53 learner registration, learning, practice assessments, results and learner access management.
- **T’s Driving School** — driving-school operations and learner services. Its repository, data source and integration contract must be confirmed before connection; do not assume it is the same product as Ekhaya K53.
- **Ekhaya Hub** — merchants, stores, products, storefronts and subscriptions.
- **Ekhaya Price Checker** — sellers, marketplace searches, credits and usage.
- **Ekhaya Elevate** — business growth services and related customer activity; integration scope and source data must be confirmed before live reporting.
- **Ekhaya POS** — businesses, tills, branches, sales, staff and inventory.

Additional registered products include:

- **Ekhaya Business Leads** — lead inventory, allocations, subscriptions and payments.
- **Digital Solutions** — client projects, service delivery, support and renewals.
- **Future products** — added through the master product register and standard integration contract.

The dashboard must clearly distinguish connected live data from products that are registered but not yet integrated. It must never display fabricated or placeholder counts as live figures.

## Master control-plane responsibilities

- Product registry and integration health.
- Central owner access and verified account-link oversight.
- Merchant, seller and customer directory summaries.
- Subscription and revenue oversight with separate source ledgers.
- Cross-product activity and audit history.
- Security, roles, permissions and administrative controls.
- Support and service operations.

## Data and payment boundaries

Each product remains the source of truth for its own customers, merchants, orders, sales, subscriptions, payment events and operational records. The master portal may aggregate authorized summaries, but it must not merge independent ledgers or silently write into product databases.

The master portal's own platform subscription revenue is distinct from Hub merchant payments, POS sales, Price Checker customer payments and Business Leads subscriptions.

## Security principles

- Server-side owner authorization on every privileged route and operation.
- No service-role secrets or integration credentials in browser code.
- Product integrations use scoped, authenticated server-to-server requests.
- Account linking requires proof of control of both accounts; email matching alone is insufficient.
- Log administrative access, integration changes, account linking and sensitive actions.
- Show source, freshness and integration health for every live metric.
- Fail product integrations independently; one product outage must not break the master portal.

## Current integration status

All six core products are registered in the ecosystem scope. Registration is not a connection status. Development adapters and owner-only views are being built for Hub, Price Checker and POS. Hub's signed summary, merchant, store and activity endpoints; Price Checker's source-schema summary and paginated seller directory; and POS's signed summary and business directory have development implementations. They must not be described as production-connected until server environment variables are configured, required product-side migrations are applied in the approved environment, and end-to-end source-data tests pass. Ekhaya K53, T’s Driving School and Ekhaya Elevate are registered for oversight, but their source repositories, integration contracts, credentials and live data connections must be confirmed and tested before they are represented as connected. Business Leads and Digital Solutions remain registered but are not part of this six-product integration milestone.

## Deployment

Permanent dashboard URL: `https://ekhayatech.co.za/owner/`.

The Owner Portal must be integrated under the existing main-domain application route. Do not attach the apex domain to this project or introduce a separate owner subdomain. Preserve the main homepage, Price Checker routes, Hub hostname, POS routes, authentication callbacks, cookies, static assets and API paths. The routing implementation must be validated in a non-production environment before any production routing change.

Production deployment (including previews), DNS or domain routing changes, production database changes and product-side mutations require separate explicit approval using the exact word `APPROVE`. No OTP is required. A code commit or pull request does not authorize deployment.
## Verified integration notes

- Price Checker owner summaries use only the current source tables: `profiles`, `subscriptions`, `marketplace_connections`, `user_daily_usage` and `api_usage_ledger`. Partner programme, referral, commission and paid search-credit record counts are shown on the read-only Partner page using tables verified in the live Price Checker database. The checked-in Price Checker migration directory is incomplete relative to the live migration history.
- Partner programme, referral, commission and statement summaries are available from the verified Price Checker source tables; unavailable source data must remain visibly unavailable rather than being inferred or replaced with placeholder records.
- Hub and POS owner endpoints use signed, read-only requests. Their development endpoints must pass CI and source-database migration checks before the portal is described as connected.
- A successful CI build validates code only; it does not prove production credentials, migration state, DNS, or live end-to-end connectivity.

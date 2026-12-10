# Ekhaya Technologies Master Owner Portal

The master control centre for the Ekhaya Technologies ecosystem. It provides central owner oversight across current and future products while each product retains its own operational application, data and transaction records.

## Product register

- **Ekhaya Hub** — merchants, stores, products and subscriptions.
- **Ekhaya POS** — businesses, tills, branches, sales, staff and inventory.
- **Ekhaya Price Checker** — sellers, marketplace searches, credits and usage.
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

The current implementation has live-summary adapters for Price Checker and a signed Hub integration contract. POS, Business Leads and Digital Solutions are registered in the master dashboard but are not yet connected to live data. Their cards must remain visibly marked as requiring integration until their authenticated adapters and acceptance tests are complete.

## Deployment

Target hostname: `portal.ekhayatech.co.za`.

Production deployment, DNS changes, production database changes and product-side mutations require separate explicit approval. A code commit or pull request does not authorize deployment.

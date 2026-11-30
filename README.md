# Ekhaya Technologies Owner Portal

The central owner dashboard for Ekhaya Technologies products.

## Product boundary

This portal is a separate application. Ekhaya Hub and Ekhaya Price Checker remain independent products with their own authentication, databases, billing and customer records.

The portal will consume narrowly scoped, authenticated product-summary APIs. The first release is read-only toward connected products.

## Initial modules

- Overview: cross-product operational summaries and integration health.
- Ekhaya Hub: merchant/store/subscription summary.
- Price Checker: subscriber, usage and credit summaries.
- Accounts: account-linking status and product access mapping.
- Platform billing: Ekhaya Technologies subscription billing only.
- Administration: owner roles, audit history and security settings.

Merchant checkout payments and Price Checker transactions must never be conflated with Ekhaya Technologies platform subscription revenue.

## Security principles

- Separate portal authentication and database.
- Server-side authorization on every privileged route and data operation.
- No service-role secrets in browser code.
- Product integrations use short-lived, scoped credentials and server-to-server requests.
- Linking accounts requires proof of control of both accounts; email matching alone is insufficient.
- Log administrative access, integration changes, account linking and sensitive actions.
- No product-side mutations in the first release: no suspensions, role changes, refunds, subscription edits or payment mutations.

## Deployment

Target hostname: `portal.ekhayatech.co.za`

The portal must have its own Vercel project and dedicated Supabase project. Do not reuse either product's project or database.

## Current status

This repository is the initial architecture and application foundation. No product credentials, production database changes, custom-domain DNS changes or production deployments are made by this commit.

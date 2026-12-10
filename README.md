# Ekhaya Technologies Owner Portal

The central owner dashboard for Ekhaya Technologies products.

## Product boundary

The Owner Portal is a separate application, but it reuses the existing `ekhaya-commerce-platform` Supabase project for portal authentication and portal-owned data. Its records live in an isolated `owner_portal` Postgres schema. This avoids creating another Supabase project while keeping the portal's authorization and audit data distinct from Price Checker tables.

- Ekhaya Hub remains in its own Supabase project and remains the source of truth for Hub merchants, stores, products, subscriptions and merchant payments.
- Ekhaya Price Checker remains in the existing `ekhaya-commerce-platform` project and keeps its existing public tables, authentication, subscriptions and seller records unchanged.
- The Owner Portal uses the `owner_portal` schema for portal profiles, owner authorization, audit events, integration health and account-link metadata.
- Existing Seller and Partner management remain separate modules. Price Checker sellers, Partners and Hub Merchants must never be merged into one record type or subscription system.

## Data flow

- Portal authentication uses the existing Supabase Auth service in `ekhaya-commerce-platform`.
- Portal role checks use `owner_portal.portal_profiles`; Price Checker `public.profiles`, `partner_owner_access` and product roles do not grant portal access.
- Price Checker read-only summaries are queried server-side from the existing project after portal-owner authorization.
- Hub summaries are retrieved through a narrowly scoped, authenticated Hub server-to-server API. The portal must not connect directly to Hub's database.
- No product credentials or Supabase service-role keys are exposed to browser code.

## Initial modules

- Overview: cross-product operational summaries and integration health.
- Ekhaya Hub: merchant/store/subscription summary.
- Price Checker: seller, subscriber, usage and credit summaries.
- Partners: existing partner program and referral oversight, kept separate from sellers and Hub merchants.
- Accounts: account-linking status and product access mapping.
- Platform billing: Ekhaya Technologies subscription billing only.
- Administration: owner roles, audit history and security settings.

Merchant checkout payments and Price Checker transactions must never be conflated with Ekhaya Technologies platform subscription revenue.

## Security principles

- Server-side authorization on every privileged route and data operation.
- No service-role secrets in browser code.
- Expose only the `owner_portal` schema required by the portal client; keep audit, integration and account-link tables server-only.
- Use read-only product summaries in the first release.
- Linking accounts requires proof of control of both accounts; email matching alone is insufficient.
- Log administrative access, integration changes, account linking and sensitive actions.
- No product-side mutations in the first release: no suspensions, role changes, refunds, subscription edits or payment mutations.

## Deployment

Target hostname: `portal.ekhayatech.co.za`.

The portal has its own application repository and Vercel project. It reuses the existing `ekhaya-commerce-platform` Supabase project and an isolated `owner_portal` schema. Do not create another Supabase project for this portal.

## Current status

This repository is the initial architecture and application foundation. The portal schema migration and authentication/dashboard implementation are under development. No Vercel deployment, production DNS change or product-side mutation is authorized by this work.

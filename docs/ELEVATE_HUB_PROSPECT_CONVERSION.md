# Ekhaya Elevate prospect conversion — Owner Portal contract

## Status
This document defines the owner-side handoff boundary. It does not authorize production configuration, migration application, merge or deployment.

## Authority
- Every browser action must pass `requirePortalOwner()` and use the existing active `portal_owner_profile` role.
- The portal, not the Elevate browser session, is the authority for initiating a Hub-side owner action.
- Never accept a merchant user ID, email verification flag, plan, subscription state or store ID as authoritative from the browser.

## Hub intake
- Endpoint: `POST /api/integrations/elevate/prospects` on the Hub origin.
- Environment: `EKHAYA_HUB_OWNER_ACTIONS_URL` remains for the existing owner actions; configure a separate `EKHAYA_HUB_ELEVATE_PROSPECTS_URL` for this intake.
- Shared secret: existing server-only `EKHAYA_HUB_INTEGRATION_SECRET`.
- Canonical signature: `timestamp.nonce.POST.pathname.sha256(rawBody)`, HMAC-SHA256 hex in `x-ekhaya-signature`; timestamp and nonce in their respective headers.
- Hub enforces a five-minute timestamp window and rejects reused nonces.

## Required body
```json
{
  "sourceProspectId": "source prospect identifier",
  "sourceOwnerUserId": "Elevate prospect owner identifier",
  "requestId": "UUID",
  "merchantEmail": "optional merchant email",
  "merchantName": "contact or merchant name",
  "businessName": "business name",
  "businessWebsite": "optional public HTTP(S) website",
  "businessPhone": "optional phone",
  "businessDescription": "optional short description"
}
```

## Workflow states
Hub currently records intake only. It does not yet invite users, match identities, create stores or change subscriptions. Next implementation stages:
1. Resolve an existing Hub identity through a complete, trusted auth lookup; never match on a client assertion.
2. If no identity exists, initiate the Hub's existing signup/invitation flow without setting a password or marking email verified.
3. Require email verification and a valid active/trialing Hub subscription before store creation.
4. Enforce the current plan's store quota in a server-side database function.
5. Provision a draft store and owner membership atomically inside Hub; record the resulting store ID.
6. Reconcile cross-database outcomes using idempotent state transitions; Neon and Supabase cannot share one transaction.

## Security / acceptance
- Do not log secrets, raw auth tokens or full payment payloads.
- All actions must be owner-authenticated, reasoned and audited.
- A duplicate source prospect returns the existing Hub conversion record.
- An expired/replayed signature is rejected.
- Unverified or unknown users cannot access a merchant store.
- No subscription is created, upgraded or marked paid by prospect conversion.
- No production migration or deployment is part of this branch.

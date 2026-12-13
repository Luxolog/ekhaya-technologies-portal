# Ekhaya Elevate prospect conversion — Owner Portal contract

## Status
This document defines the owner-side handoff boundary. It does not authorize production configuration, migration application, merge or deployment.

## Authority
- Every browser action must pass `requirePortalOwner()` and use the existing active `portal_owner_profile` role.
- The portal, not the Elevate browser session, is the authority for initiating a Hub-side owner action.
- Never accept a merchant user ID, email verification flag, plan, subscription state or store ID as authoritative from the browser.

## Owner-authorized conversion handoff
- Browser endpoint: `POST /api/owner/elevate-conversions` on the Owner Portal. It verifies the existing active owner profile and accepts only a prospect ID.
- Elevate assertion endpoint: `GET /api/integrations/owner/prospects?id=<uuid>` on Elevate. It returns the prospect's owner ID and business details only after a server-to-server HMAC signature is verified.
- Hub intake endpoint: `POST /api/integrations/elevate/prospects` on the Hub origin.
- Portal server environment: `EKHAYA_ELEVATE_PROSPECT_LOOKUP_URL`, `EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET`, `EKHAYA_HUB_ELEVATE_INTAKE_URL`, and existing `EKHAYA_HUB_INTEGRATION_SECRET`.
- Elevate server environment: `EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET`.
- Hub server environment: existing `EKHAYA_HUB_INTEGRATION_SECRET` and `SUPABASE_SECRET_KEY`.
- Keep the Elevate owner-integration secret separate from the Hub integration secret; never expose either to browser code.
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
The Owner Portal now verifies its owner session, retrieves the prospect through the signed Elevate assertion endpoint, and submits the verified source owner ID plus prospect data to Hub. Hub records intake idempotently. A service-role-only Hub RPC has also been added to atomically create a draft store and owner membership after checking email verification, active/trialing subscription, and the current plan's store quota. The RPC is not yet wired to the intake endpoint.

Remaining implementation stages:
1. Resolve existing Hub identity through a complete, trusted auth lookup; never match on a client assertion. Unknown identities must remain awaiting signup.
2. Connect the Hub intake record to the provisioning RPC only after a verified Hub identity is resolved.
3. Initiate the existing Hub signup/invitation flow for new users without setting a password or marking email verified.
4. Add conversion status retrieval and owner-facing status/actions; reflect successful conversion back into Elevate CRM.
5. Reconcile cross-database outcomes using idempotent state transitions; Neon and Supabase cannot share one transaction.

## Security / acceptance
- Do not log secrets, raw auth tokens or full payment payloads.
- All actions must be owner-authenticated, reasoned and audited.
- A duplicate source prospect returns the existing Hub conversion record.
- An expired/replayed signature is rejected.
- Unverified or unknown users cannot access a merchant store.
- No subscription is created, upgraded or marked paid by prospect conversion.
- No production migration or deployment is part of this branch.


## Owner dashboard controls

The owner-only route `/elevate-conversions` lists the latest 100 active Elevate prospects through the signed Elevate assertion endpoint. The page calls the existing owner-authorized `/api/owner/elevate-conversions` route to hand off a prospect and displays persistent Hub conversion states on refresh.

The Hub integration endpoint also supports signed GET status reads. The portal uses the existing `EKHAYA_HUB_ELEVATE_INTAKE_URL` and `EKHAYA_HUB_INTEGRATION_SECRET` configuration for this read path; it does not expose the Hub service-role key to the browser.

Conversion is deliberately gated by the existing Hub account and billing lifecycle:
- No account: `awaiting_signup`.
- Existing account with unverified email: `awaiting_email_verification`.
- Verified account without an eligible active/trialing subscription or available plan quota: provisioning is rejected by the Hub RPC and remains safely retryable after the merchant completes the Hub requirements.
- Eligible verified account: Hub creates a draft store and owner membership atomically.

No password is generated, no email is marked verified, no subscription is created, and no store is published by this integration.


## CRM completion callback

When Hub confirms a store was provisioned, the Owner Portal sends a second signed server-to-server callback to Elevate. Elevate verifies the shared integration signature and confirms both the prospect ID and original Elevate owner ID before changing the prospect pipeline stage to `converted`.

If Hub provisioning succeeds but the Elevate callback is unavailable, the conversion remains successful in Hub and the portal records `crmSync: pending_retry`. Pressing **Send to Hub** again is idempotent: Hub returns the already-provisioned store and the portal retries the CRM stage callback. The Hub store ID is never accepted from browser input; it comes from the signed Hub response.

## Production configuration

Set these server-only variables in the respective hosting projects before release:

- Elevate: `EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET`
- Hub: `EKHAYA_HUB_INTEGRATION_SECRET`
- Owner Portal: `EKHAYA_ELEVATE_PROSPECT_LOOKUP_URL`, `EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET`, `EKHAYA_HUB_ELEVATE_INTAKE_URL`, and `EKHAYA_HUB_INTEGRATION_SECRET`

The Elevate secret must match between Elevate and Owner Portal. The Hub secret must match between Hub and Owner Portal. Use high-entropy values and keep them server-only; never add them to a `NEXT_PUBLIC_*` variable or commit them to source control.

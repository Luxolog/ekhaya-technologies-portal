import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function sign(secret: string, value: string) {
  return createHmac("sha256", secret).update(value).digest("hex");
}
function signatureMatches(expected: string, supplied: string) {
  if (!/^[a-f0-9]{64}$/i.test(supplied)) return false;
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(supplied, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}


export async function GET(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return NextResponse.json({ error: "A same-origin owner request is required." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
  }
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in is required." }, { status: 401 });
  const admin = createAdminClient();
  const { data: profile, error: ownerError } = await admin.from("portal_owner_profile")
    .select("role,status").eq("user_id", user.id).maybeSingle();
  if (ownerError || profile?.role !== "owner" || profile.status !== "active") {
    return NextResponse.json({ error: "Owner authorization is required." }, { status: 403 });
  }
  const endpoint = process.env.EKHAYA_ELEVATE_PROSPECT_LOOKUP_URL;
  const secret = process.env.EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET;
  if (!endpoint || !secret) return NextResponse.json({ error: "Elevate prospect integration is not configured." }, { status: 503 });
  try {
    const url = new URL(endpoint);
    url.searchParams.set("list", "1");
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomUUID();
    const signature = sign(secret, `${timestamp}.${nonce}.GET.${url.pathname}${url.search}`);
    const response = await fetch(url, {
      headers: { "x-ekhaya-timestamp": timestamp, "x-ekhaya-nonce": nonce, "x-ekhaya-signature": signature },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const result = await response.json().catch(() => ({})) as { success?: boolean; prospects?: Record<string, unknown>[]; error?: string };
    if (!response.ok || result.success !== true) return NextResponse.json({ error: result.error ?? "Unable to load Elevate prospects." }, { status: 502 });

    const hubEndpoint = process.env.EKHAYA_HUB_ELEVATE_INTAKE_URL;
    const hubSecret = process.env.EKHAYA_HUB_INTEGRATION_SECRET;
    let conversions: Record<string, unknown>[] = [];
    let hubStatusAvailable = false;
    if (hubEndpoint && hubSecret) {
      const hubUrl = new URL(hubEndpoint);
      const hubTimestamp = Math.floor(Date.now() / 1000).toString();
      const hubNonce = randomUUID();
      const hubSignature = sign(hubSecret, `${hubTimestamp}.${hubNonce}.GET.${hubUrl.pathname}${hubUrl.search}`);
      const hubResponse = await fetch(hubUrl, {
        headers: { "x-ekhaya-timestamp": hubTimestamp, "x-ekhaya-nonce": hubNonce, "x-ekhaya-signature": hubSignature },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      const hubResult = await hubResponse.json().catch(() => ({})) as { success?: boolean; conversions?: Record<string, unknown>[] };
      if (hubResponse.ok && hubResult.success) { conversions = hubResult.conversions ?? []; hubStatusAvailable = true; }
    }
    return NextResponse.json({ prospects: result.prospects ?? [], conversions, hubStatusAvailable }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Elevate prospect service could not be reached." }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  try {
    if (!origin || new URL(origin).origin !== new URL(request.url).origin) {
      return NextResponse.json({ error: "A same-origin owner request is required." }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in is required." }, { status: 401 });

  const admin = createAdminClient();
  const { data: profile, error: ownerError } = await admin.from("portal_owner_profile")
    .select("role,status").eq("user_id", user.id).maybeSingle();
  if (ownerError || profile?.role !== "owner" || profile.status !== "active") {
    return NextResponse.json({ error: "Owner authorization is required." }, { status: 403 });
  }

  let body: { prospectId?: string };
  try { body = await request.json() as { prospectId?: string }; }
  catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (!body.prospectId || !uuid.test(body.prospectId)) {
    return NextResponse.json({ error: "A valid Elevate prospect ID is required." }, { status: 400 });
  }

  const elevateEndpoint = process.env.EKHAYA_ELEVATE_PROSPECT_LOOKUP_URL;
  const elevateSecret = process.env.EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET;
  const hubEndpoint = process.env.EKHAYA_HUB_ELEVATE_INTAKE_URL;
  const hubSecret = process.env.EKHAYA_HUB_INTEGRATION_SECRET;
  if (!elevateEndpoint || !elevateSecret || !hubEndpoint || !hubSecret) {
    return NextResponse.json({ error: "Prospect conversion integration is not fully configured." }, { status: 503 });
  }

  const requestId = randomUUID();
  try {
    const lookupUrl = new URL(elevateEndpoint);
    lookupUrl.searchParams.set("id", body.prospectId);
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomUUID();
    const lookupSignature = sign(elevateSecret, `${timestamp}.${nonce}.GET.${lookupUrl.pathname}${lookupUrl.search}`);
    const lookup = await fetch(lookupUrl, {
      headers: { "x-ekhaya-timestamp": timestamp, "x-ekhaya-nonce": nonce, "x-ekhaya-signature": lookupSignature },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const lookupPayload = await lookup.json().catch(() => ({})) as { success?: boolean; error?: string; prospect?: Record<string, unknown> };
    if (!lookup.ok || lookupPayload.success !== true || !lookupPayload.prospect) {
      return NextResponse.json({ error: lookupPayload.error ?? "Elevate could not verify this prospect." }, { status: lookup.status === 404 ? 404 : 502 });
    }

    const prospect = lookupPayload.prospect;
    const sourceOwnerUserId = typeof prospect.owner_user_id === "string" ? prospect.owner_user_id : "";
    const merchantName = (typeof prospect.contact_person === "string" && prospect.contact_person.trim())
      ? prospect.contact_person.trim()
      : String(prospect.name ?? "").trim();
    const businessName = String(prospect.name ?? "").trim();
    const merchantEmail = typeof prospect.email === "string" ? prospect.email.trim().toLowerCase() : "";
    if (!sourceOwnerUserId || !businessName || !merchantName) {
      return NextResponse.json({ error: "The Elevate prospect is missing required owner or business details." }, { status: 422 });
    }

    const payload = {
      sourceProspectId: body.prospectId,
      sourceOwnerUserId,
      requestId,
      merchantName,
      merchantEmail,
      businessName,
      businessWebsite: typeof prospect.website_url === "string" ? prospect.website_url : null,
      businessPhone: typeof prospect.phone === "string" ? prospect.phone : null,
      businessDescription: typeof prospect.notes === "string" ? prospect.notes.slice(0, 2000) : null,
      ownerPortalActorUserId: user.id,
    };
    const rawBody = JSON.stringify(payload);
    const hubUrl = new URL(hubEndpoint);
    const hubTimestamp = Math.floor(Date.now() / 1000).toString();
    const hubNonce = randomUUID();
    const digest = createHash("sha256").update(rawBody).digest("hex");
    const hubSignature = sign(hubSecret, `${hubTimestamp}.${hubNonce}.POST.${hubUrl.pathname}.${digest}`);
    const response = await fetch(hubUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-ekhaya-timestamp": hubTimestamp,
        "x-ekhaya-nonce": hubNonce,
        "x-ekhaya-signature": hubSignature,
      },
      body: rawBody,
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    const result = await response.json().catch(() => ({})) as { success?: boolean; error?: string; conversion?: { id?: string; status?: string; provisioned_store_id?: string | null } };
    if (!response.ok || result.success !== true) {
      await admin.from("portal_audit_events").insert({
        actor_user_id: user.id, action: "elevate.prospect_conversion", target_type: "elevate_prospect",
        target_ref: body.prospectId, outcome: "failure", request_id: requestId,
        metadata: { error: result.error ?? "hub_intake_failed" },
      });
      return NextResponse.json({ error: result.error ?? "Hub did not accept the conversion request." }, { status: response.status >= 400 && response.status < 500 ? response.status : 502 });
    }

    let crmSync = "not_required";
    if (result.conversion?.status === "provisioned" && result.conversion.provisioned_store_id) {
      const callbackUrl = new URL(elevateEndpoint);
      const callbackPayload = {
        prospectId: body.prospectId,
        ownerUserId: sourceOwnerUserId,
        hubStoreId: result.conversion.provisioned_store_id,
      };
      const callbackBody = JSON.stringify(callbackPayload);
      const callbackTimestamp = Math.floor(Date.now() / 1000).toString();
      const callbackNonce = randomUUID();
      const callbackDigest = createHash("sha256").update(callbackBody).digest("hex");
      const callbackSignature = sign(elevateSecret, `${callbackTimestamp}.${callbackNonce}.POST.${callbackUrl.pathname}.${callbackDigest}`);
      try {
        const callback = await fetch(callbackUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-ekhaya-timestamp": callbackTimestamp,
            "x-ekhaya-nonce": callbackNonce,
            "x-ekhaya-signature": callbackSignature,
          },
          body: callbackBody,
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        });
        crmSync = callback.ok ? "synced" : "pending_retry";
      } catch {
        crmSync = "pending_retry";
      }
    }

    await admin.from("portal_audit_events").insert({
      actor_user_id: user.id, action: "elevate.prospect_conversion", target_type: "elevate_prospect",
      target_ref: body.prospectId, outcome: "success", request_id: requestId,
      metadata: { conversionId: result.conversion?.id ?? null, sourceOwnerUserId, crmSync },
    });
    return NextResponse.json({ success: true, requestId, conversion: result.conversion, crmSync }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Prospect conversion service could not be reached. No conversion was confirmed." }, { status: 502 });
  }
}

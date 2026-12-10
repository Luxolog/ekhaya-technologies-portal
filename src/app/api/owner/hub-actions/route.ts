import { createHmac, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

type OwnerAction = "merchant.suspend" | "merchant.reactivate" | "store.unpublish" | "store.restore";

function isUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return NextResponse.json({ error: "A same-origin request is required." }, { status: 403 });
  try {
    if (new URL(origin).origin !== new URL(request.url).origin) {
      return NextResponse.json({ error: "Cross-origin owner actions are not allowed." }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in is required." }, { status: 401 });

  const admin = createAdminClient();
  const { data: ownerProfile, error: ownerError } = await admin
    .from("portal_owner_profile")
    .select("role,status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (ownerError || ownerProfile?.role !== "owner" || ownerProfile.status !== "active") {
    return NextResponse.json({ error: "Owner authorization is required." }, { status: 403 });
  }

  let input: { action?: OwnerAction; merchantId?: string; storeId?: string; reason?: string };
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const actions: OwnerAction[] = ["merchant.suspend", "merchant.reactivate", "store.unpublish", "store.restore"];
  if (!input.action || !actions.includes(input.action) || !isUuid(input.merchantId)
      || typeof input.reason !== "string" || input.reason.trim().length < 10 || input.reason.trim().length > 1000) {
    return NextResponse.json({ error: "Select a valid action and provide a reason of 10–1,000 characters." }, { status: 400 });
  }
  const isStoreAction = input.action.startsWith("store.");
  if (isStoreAction && !isUuid(input.storeId)) return NextResponse.json({ error: "A valid store is required." }, { status: 400 });
  if (!isStoreAction && input.storeId) return NextResponse.json({ error: "Merchant actions must not include a store ID." }, { status: 400 });

  const endpoint = process.env.EKHAYA_HUB_OWNER_ACTIONS_URL;
  const secret = process.env.EKHAYA_OWNER_INTEGRATION_SECRET;
  if (!endpoint || !secret) return NextResponse.json({ error: "The signed Hub owner-action integration is not configured." }, { status: 503 });

  const requestId = randomUUID();
  const payload = {
    action: input.action,
    merchantId: input.merchantId,
    ...(isStoreAction ? { storeId: input.storeId } : {}),
    actorUserId: user.id,
    reason: input.reason.trim(),
    requestId,
  };
  const rawBody = JSON.stringify(payload);
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = randomUUID();

  let hubResponse: Response;
  let result: Record<string, unknown> = {};
  try {
    const url = new URL(endpoint);
    const signature = createHmac("sha256", secret)
      .update(`${timestamp}.${nonce}.POST.${url.pathname}.${(await import("node:crypto")).createHash("sha256").update(rawBody).digest("hex")}`)
      .digest("hex");
    hubResponse = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-ekhaya-timestamp": timestamp,
        "x-ekhaya-nonce": nonce,
        "x-ekhaya-signature": signature,
      },
      body: rawBody,
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    result = await hubResponse.json().catch(() => ({})) as Record<string, unknown>;
  } catch {
    await admin.from("portal_audit_events").insert({
      actor_user_id: user.id,
      action: `hub.${input.action}`,
      target_type: isStoreAction ? "store" : "merchant",
      target_ref: isStoreAction ? input.storeId : input.merchantId,
      outcome: "failed",
      request_id: requestId,
      metadata: { reason: input.reason.trim(), error: "hub_unreachable" },
    });
    return NextResponse.json({ error: "Hub could not be reached. No successful action was confirmed." }, { status: 502 });
  }

  if (!hubResponse.ok || result.success !== true) {
    await admin.from("portal_audit_events").insert({
      actor_user_id: user.id,
      action: `hub.${input.action}`,
      target_type: isStoreAction ? "store" : "merchant",
      target_ref: isStoreAction ? input.storeId : input.merchantId,
      outcome: "failed",
      request_id: requestId,
      metadata: { reason: input.reason.trim(), error: result.error ?? "hub_action_failed" },
    });
    return NextResponse.json({ error: result.error ?? "Hub rejected the requested action." }, { status: hubResponse.status >= 400 && hubResponse.status < 500 ? hubResponse.status : 502 });
  }

  const { error: auditError } = await admin.from("portal_audit_events").insert({
    actor_user_id: user.id,
    action: `hub.${input.action}`,
    target_type: isStoreAction ? "store" : "merchant",
    target_ref: isStoreAction ? input.storeId : input.merchantId,
    outcome: "success",
    request_id: requestId,
    metadata: {
      reason: input.reason.trim(),
      hubActionId: result.actionId ?? null,
      previousState: result.previousState ?? null,
      newState: result.newState ?? null,
      auditWarning: result.auditWarning ?? null,
    },
  });

  return NextResponse.json({
    success: true,
    action: input.action,
    requestId,
    auditWarning: auditError ? "The Hub action succeeded, but the Owner Portal audit copy could not be written. The Hub-side action record remains available." : result.auditWarning ?? null,
  }, { headers: { "Cache-Control": "no-store" } });
}

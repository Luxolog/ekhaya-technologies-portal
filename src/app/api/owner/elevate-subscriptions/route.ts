import { createHash, createHmac, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sign(secret: string, value: string) {
  return createHmac("sha256", secret).update(value).digest("hex");
}
function validOwner(userId: string, role?: string, status?: string) {
  return Boolean(userId && role === "owner" && status === "active");
}
type OwnerSession = { user?: { id: string }; response?: NextResponse };
async function ownerSession(): Promise<OwnerSession> {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { response: NextResponse.json({ error: "Sign in is required." }, { status: 401 }) };
  const admin = createAdminClient();
  const { data: profile, error: profileError } = await admin.from("portal_owner_profile")
    .select("role,status").eq("user_id", user.id).maybeSingle();
  if (profileError || !validOwner(user.id, profile?.role, profile?.status)) {
    return { response: NextResponse.json({ error: "Active owner authorization is required." }, { status: 403 }) };
  }
  return { user };
}
async function signedFetch(url: URL, secret: string, method: "GET" | "POST", rawBody = "") {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = randomUUID();
  const canonical = method === "GET"
    ? `${timestamp}.${nonce}.GET.${url.pathname}${url.search}`
    : `${timestamp}.${nonce}.POST.${url.pathname}.${createHash("sha256").update(rawBody).digest("hex")}`;
  const signature = sign(secret, canonical);
  return fetch(url, {
    method,
    headers: {
      "x-ekhaya-timestamp": timestamp,
      "x-ekhaya-nonce": nonce,
      "x-ekhaya-signature": signature,
      ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
    },
    ...(method === "POST" ? { body: rawBody } : {}),
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
}

export async function GET() {
  const auth = await ownerSession();
  if (auth.response) return auth.response;
  const endpoint = process.env.EKHAYA_ELEVATE_SUBSCRIPTIONS_LOOKUP_URL;
  const secret = process.env.EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET;
  if (!endpoint || !secret) return NextResponse.json({ error: "Elevate subscription integration is not configured." }, { status: 503 });
  try {
    const url = new URL(endpoint);
    const response = await signedFetch(url, secret, "GET");
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return NextResponse.json({ error: payload.error || "Elevate subscription service unavailable." }, { status: 502 });
    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to reach the Elevate subscription service." }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const auth = await ownerSession();
  if (auth.response) return auth.response;
  const endpoint = process.env.EKHAYA_ELEVATE_SUBSCRIPTIONS_LOOKUP_URL;
  const secret = process.env.EKHAYA_ELEVATE_OWNER_INTEGRATION_SECRET;
  if (!endpoint || !secret) return NextResponse.json({ error: "Elevate subscription integration is not configured." }, { status: 503 });
  const body = await request.json().catch(() => null) as { ownerUserId?: string; action?: string; reason?: string } | null;
  const ownerUserId = typeof body?.ownerUserId === "string" ? body.ownerUserId.trim() : "";
  const action = body?.action;
  const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 500) : "";
  if (!ownerUserId || !["suspend", "restore"].includes(String(action)) || reason.length < 5) {
    return NextResponse.json({ error: "Select a customer, action and reason of at least five characters." }, { status: 400 });
  }
  const rawBody = JSON.stringify({ ownerUserId, actorUserId: auth.user!.id, action, reason });
  try {
    const response = await signedFetch(new URL(endpoint), secret, "POST", rawBody);
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return NextResponse.json({ error: payload.error || "Owner action failed." }, { status: response.status });
    return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Unable to reach the Elevate subscription service." }, { status: 502 });
  }
}

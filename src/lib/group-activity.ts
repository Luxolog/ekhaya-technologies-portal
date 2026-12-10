import "server-only";

import { createHmac, randomUUID } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { getHubActivity } from "@/lib/hub-activity";

export type GroupActivityEvent = {
  id: string;
  source: "ekhaya-hub" | "ekhaya-pos" | "price-checker" | "owner-portal";
  event_type: string;
  category: string;
  target_type: string;
  target_id: string | null;
  target_name: string | null;
  description: string;
  outcome: "success" | "failure" | "pending";
  created_at: string;
};

type PosActivityResponse = {
  product?: string;
  generatedAt?: string;
  totalCount?: number;
  events?: Array<{
    id: string;
    event_type: string;
    category: string;
    target_type: string;
    target_id: string | null;
    target_name: string | null;
    description: string;
    outcome: "success" | "failure" | "pending";
    created_at: string;
  }>;
};

async function getPosActivity(from: string): Promise<{ events: GroupActivityEvent[]; totalCount: number } | null> {
  const endpoint = process.env.EKHAYA_POS_ACTIVITY_URL;
  const secret = process.env.EKHAYA_POS_INTEGRATION_SECRET;
  if (!endpoint || !secret) return null;
  try {
    const url = new URL(endpoint);
    const params = new URLSearchParams({ page: "1", pageSize: "50", from });
    url.search = params.toString();
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomUUID();
    const signature = createHmac("sha256", secret)
      .update(timestamp + "." + nonce + ".GET." + url.pathname + url.search)
      .digest("hex");
    const response = await fetch(url, {
      method: "GET",
      headers: { "x-ekhaya-timestamp": timestamp, "x-ekhaya-nonce": nonce, "x-ekhaya-signature": signature },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return null;
    const payload = await response.json() as PosActivityResponse;
    if (payload.product !== "ekhaya-pos" || !payload.generatedAt || !Array.isArray(payload.events)) return null;
    return {
      totalCount: payload.totalCount ?? 0,
      events: payload.events.map(event => ({ ...event, source: "ekhaya-pos" as const })),
    };
  } catch {
    return null;
  }
}

export async function getGroupActivity() {
  const from = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
  const [hub, pos] = await Promise.all([
    getHubActivity({ page: 1, pageSize: 50, from }),
    getPosActivity(from),
  ]);

  let priceChecker: { events: GroupActivityEvent[]; totalCount: number } | null = null;
  let ownerPortal: { events: GroupActivityEvent[]; totalCount: number } | null = null;

  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const admin = createAdminClient();
      const since = new Date(from + "T00:00:00.000Z").toISOString();
      const [usageResult, auditResult] = await Promise.all([
        admin.from("api_usage_ledger")
          .select("id,provider,action,marketplace,request_status,actor_id,created_at", { count: "exact" })
          .gte("created_at", since)
          .order("created_at", { ascending: false })
          .limit(50),
        admin.schema("owner_portal").from("portal_audit_events")
          .select("id,action,target_type,target_ref,outcome,created_at", { count: "exact" })
          .gte("created_at", since)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

      if (!usageResult.error) {
        const actors = [...new Set((usageResult.data ?? []).map(row => row.actor_id).filter(Boolean))] as string[];
        const profiles = actors.length
          ? await admin.from("profiles").select("id,display_name").in("id", actors)
          : { data: [], error: null };
        if (!profiles.error) {
          const names = new Map((profiles.data ?? []).map(profile => [profile.id, profile.display_name || "Seller"]));
          priceChecker = {
            totalCount: usageResult.count ?? 0,
            events: (usageResult.data ?? []).map(row => ({
              id: "price-checker:" + row.id,
              source: "price-checker" as const,
              event_type: "api." + row.action,
              category: "usage",
              target_type: "marketplace",
              target_id: row.marketplace,
              target_name: row.actor_id ? names.get(row.actor_id) ?? "Seller" : "System",
              description: row.provider + " · " + row.action + (row.marketplace ? " · " + row.marketplace : ""),
              outcome: row.request_status === "failed" ? "failure" as const : "success" as const,
              created_at: row.created_at,
            })),
          };
        }
      }

      if (!auditResult.error) {
        ownerPortal = {
          totalCount: auditResult.count ?? 0,
          events: (auditResult.data ?? []).map(row => ({
            id: "owner-portal:" + row.id,
            source: "owner-portal" as const,
            event_type: row.action,
            category: "administration",
            target_type: row.target_type ?? "system",
            target_id: row.target_ref,
            target_name: null,
            description: row.action + (row.target_type ? " · " + row.target_type : ""),
            outcome: row.outcome === "failure" || row.outcome === "denied" ? "failure" as const : "success" as const,
            created_at: row.created_at,
          })),
        };
      }
    }
  } catch {
    // A source that cannot be queried remains visibly unavailable below.
  }

  const events: GroupActivityEvent[] = [
    ...(hub?.events ?? []).map(event => ({
      id: "hub:" + event.id,
      source: "ekhaya-hub" as const,
      event_type: event.event_type,
      category: event.event_category,
      target_type: event.target_type,
      target_id: event.target_id,
      target_name: event.storeName !== "—" ? event.storeName : event.merchantName,
      description: event.description,
      outcome: event.outcome === "failure" ? "failure" as const : "success" as const,
      created_at: event.created_at,
    })),
    ...(pos?.events ?? []),
    ...(priceChecker?.events ?? []),
    ...(ownerPortal?.events ?? []),
  ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 100);

  return {
    generatedAt: new Date().toISOString(),
    from,
    totalCount: (hub?.totalCount ?? 0) + (pos?.totalCount ?? 0) + (priceChecker?.totalCount ?? 0) + (ownerPortal?.totalCount ?? 0),
    events,
    sources: {
      hub: Boolean(hub),
      pos: Boolean(pos),
      priceChecker: Boolean(priceChecker),
      ownerPortal: Boolean(ownerPortal),
    },
    sourceCounts: {
      hub: hub?.totalCount ?? null,
      pos: pos?.totalCount ?? null,
      priceChecker: priceChecker?.totalCount ?? null,
      ownerPortal: ownerPortal?.totalCount ?? null,
    },
  };
}

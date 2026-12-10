import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export type PriceCheckerSummary = {
  sellerAccounts: number;
  activeSellerAccounts: number;
  suspendedSellerAccounts: number;
  subscriptions: number;
  activeSubscriptions: number;
  pastDueSubscriptions: number;
  marketplaceConnections: number;
  usageRequestsToday: number;
  creditsChargedToday: number;
  productSearchesToday: number;
  liveRefreshesToday: number;
  cacheHitsToday: number;
};

/**
 * Read-only owner summary built only from tables in the Price Checker
 * migrations. No partner or credit-allocation tables are assumed.
 */
export async function getPriceCheckerSummary(actorUserId: string): Promise<PriceCheckerSummary | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;

  try {
    const admin = createAdminClient();
    const now = new Date();
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const todayDate = today.toISOString().slice(0, 10);
    const [allProfiles, activeProfiles, suspendedProfiles, allSubscriptions, activeSubscriptions, pastDueSubscriptions, connections, usage, dailyUsage] = await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }),
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("account_status", "active"),
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("account_status", "suspended"),
      admin.from("subscriptions").select("id", { count: "exact", head: true }),
      admin.from("subscriptions").select("id", { count: "exact", head: true }).eq("status", "active"),
      admin.from("subscriptions").select("id", { count: "exact", head: true }).eq("status", "past_due"),
      admin.from("marketplace_connections").select("id", { count: "exact", head: true }),
      admin.from("api_usage_ledger").select("credits_charged").gte("created_at", today.toISOString()),
      admin.from("user_daily_usage").select("product_searches,live_refreshes,cache_hits").eq("usage_date", todayDate),
    ]);

    if ([allProfiles, activeProfiles, suspendedProfiles, allSubscriptions, activeSubscriptions, pastDueSubscriptions, connections, usage, dailyUsage].some(result => result.error)) return null;

    await admin.from("portal_audit_events").insert({
      actor_user_id: actorUserId,
      action: "dashboard.viewed",
      target_type: "price_checker",
      outcome: "success",
    });

    return {
      sellerAccounts: allProfiles.count ?? 0,
      activeSellerAccounts: activeProfiles.count ?? 0,
      suspendedSellerAccounts: suspendedProfiles.count ?? 0,
      subscriptions: allSubscriptions.count ?? 0,
      activeSubscriptions: activeSubscriptions.count ?? 0,
      pastDueSubscriptions: pastDueSubscriptions.count ?? 0,
      marketplaceConnections: connections.count ?? 0,
      usageRequestsToday: usage.data?.length ?? 0,
      creditsChargedToday: (usage.data ?? []).reduce((sum, row) => sum + Number(row.credits_charged ?? 0), 0),
      productSearchesToday: (dailyUsage.data ?? []).reduce((sum, row) => sum + Number(row.product_searches ?? 0), 0),
      liveRefreshesToday: (dailyUsage.data ?? []).reduce((sum, row) => sum + Number(row.live_refreshes ?? 0), 0),
      cacheHitsToday: (dailyUsage.data ?? []).reduce((sum, row) => sum + Number(row.cache_hits ?? 0), 0),
    };
  } catch {
    return null;
  }
}

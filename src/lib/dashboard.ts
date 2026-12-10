import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export type PriceCheckerSummary = {
  sellerAccounts: number;
  activeSellerAccounts: number;
  suspendedSellerAccounts: number;
  subscriptions: number;
  activeSubscriptions: number;
  pastDueSubscriptions: number;
  partners: number;
  activePartners: number;
  referrals: number;
  searchesToday: number;
};

export async function getPriceCheckerSummary(actorUserId: string): Promise<PriceCheckerSummary | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;

  try {
    const admin = createAdminClient();
    const [profiles, subscriptions, partners, referrals, usage] = await Promise.all([
      admin.from("profiles").select("account_status"),
      admin.from("subscriptions").select("status,plan_code"),
      admin.from("partner_programs").select("status"),
      admin.from("partner_referrals").select("id", { count: "exact", head: true }),
      admin.from("user_daily_usage").select("product_searches,live_refreshes").eq("usage_date", new Date().toISOString().slice(0, 10)),
    ]);

    if (profiles.error || subscriptions.error || partners.error || referrals.error || usage.error) return null;

    const sellerRows = profiles.data ?? [];
    const subscriptionRows = subscriptions.data ?? [];
    const partnerRows = partners.data ?? [];
    const usageRows = usage.data ?? [];

    await admin.schema("owner_portal").from("portal_audit_events").insert({
      actor_user_id: actorUserId,
      action: "dashboard.viewed",
      target_type: "owner_portal",
      outcome: "success",
    });

    return {
      sellerAccounts: sellerRows.length,
      activeSellerAccounts: sellerRows.filter(row => row.account_status === "active").length,
      suspendedSellerAccounts: sellerRows.filter(row => row.account_status === "suspended").length,
      subscriptions: subscriptionRows.length,
      activeSubscriptions: subscriptionRows.filter(row => row.status === "active").length,
      pastDueSubscriptions: subscriptionRows.filter(row => row.status === "past_due").length,
      partners: partnerRows.length,
      activePartners: partnerRows.filter(row => row.status === "active").length,
      referrals: referrals.count ?? 0,
      searchesToday: usageRows.reduce((sum, row) => sum + row.product_searches + row.live_refreshes, 0),
    };
  } catch {
    return null;
  }
}

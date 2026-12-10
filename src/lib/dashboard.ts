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
  pendingPartners: number;
  subscriptionPlanDistribution: Record<string, number>;
  referrals: number;
  searchesToday: number;
};

export async function getPriceCheckerSummary(): Promise<PriceCheckerSummary | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)) return null;

  try {
    const admin = createAdminClient();
    const today = new Date().toISOString().slice(0, 10);
    const [
      sellers, activeSellers, suspendedSellers,
      subscriptions, activeSubscriptions, pastDueSubscriptions,
      partners, activePartners, pendingPartners, referrals,
    ] = await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }),
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("account_status", "active"),
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("account_status", "suspended"),
      admin.from("subscriptions").select("id", { count: "exact", head: true }),
      admin.from("subscriptions").select("id", { count: "exact", head: true }).eq("status", "active"),
      admin.from("subscriptions").select("id", { count: "exact", head: true }).eq("status", "past_due"),
      admin.from("partner_programs").select("id", { count: "exact", head: true }),
      admin.from("partner_programs").select("id", { count: "exact", head: true }).eq("status", "active"),
      admin.from("partner_programs").select("id", { count: "exact", head: true }).eq("status", "pending"),
      admin.from("partner_referrals").select("id", { count: "exact", head: true }),
    ]);

    const countResults = [sellers, activeSellers, suspendedSellers, subscriptions, activeSubscriptions, pastDueSubscriptions, partners, activePartners, pendingPartners, referrals];
    if (countResults.some(result => result.error)) return null;

    const subscriptionPlanDistribution: Record<string, number> = {};
    let subscriptionOffset = 0;
    const subscriptionBatchSize = 1000;
    while (true) {
      const subscriptionPage = await admin.from("subscriptions")
        .select("plan_code")
        .order("id", { ascending: true })
        .range(subscriptionOffset, subscriptionOffset + subscriptionBatchSize - 1);
      if (subscriptionPage.error) return null;
      const rows = subscriptionPage.data ?? [];
      for (const row of rows) {
        const code = row.plan_code ?? "unknown";
        subscriptionPlanDistribution[code] = (subscriptionPlanDistribution[code] ?? 0) + 1;
      }
      if (rows.length < subscriptionBatchSize) break;
      subscriptionOffset += subscriptionBatchSize;
    }

    // PostgREST caps individual responses. Sum daily usage in ordered pages so
    // the dashboard never silently undercounts after the first 1,000 rows.
    let searchesToday = 0;
    let offset = 0;
    const batchSize = 1000;
    while (true) {
      const usage = await admin.from("user_daily_usage")
        .select("product_searches,live_refreshes")
        .eq("usage_date", today)
        .order("user_id", { ascending: true })
        .range(offset, offset + batchSize - 1);
      if (usage.error) return null;
      const rows = usage.data ?? [];
      searchesToday += rows.reduce((sum, row) => sum + Number(row.product_searches ?? 0) + Number(row.live_refreshes ?? 0), 0);
      if (rows.length < batchSize) break;
      offset += batchSize;
    }

    return {
      sellerAccounts: sellers.count ?? 0,
      activeSellerAccounts: activeSellers.count ?? 0,
      suspendedSellerAccounts: suspendedSellers.count ?? 0,
      subscriptions: subscriptions.count ?? 0,
      activeSubscriptions: activeSubscriptions.count ?? 0,
      pastDueSubscriptions: pastDueSubscriptions.count ?? 0,
      partners: partners.count ?? 0,
      activePartners: activePartners.count ?? 0,
      pendingPartners: pendingPartners.count ?? 0,
      subscriptionPlanDistribution,
      referrals: referrals.count ?? 0,
      searchesToday,
    };
  } catch {
    return null;
  }
}

export type HubSummary = {
  generatedAt: string;
  health: "healthy" | "degraded";
  summary: {
    merchantCount: number;
    verifiedMerchantCount: number;
    unverifiedMerchantCount: number;
    activeMerchantCount: number;
    suspendedMerchantCount: number;
    subscriptionPayments: {
      succeededCount: number;
      pendingCount: number;
      failedCount: number;
      confirmedRevenueZar: number;
    };
    registrationsToday: number;
    storeCount: number;
    publishedStoreCount: number;
    draftStoreCount: number;
    suspendedStoreCount: number;
    subscriptionCounts: {
      active: number;
      trialing: number;
      pending: number;
      pastDue: number;
      expired: number;
      cancelled: number;
    };
    planDistribution: Record<string, number>;
    productCount: number;
    customerEnquiryCount: number;
  };
};

export async function getHubSummary(): Promise<HubSummary | null> {
  const endpoint = process.env.EKHAYA_HUB_SUMMARY_URL;
  const secret = process.env.EKHAYA_HUB_INTEGRATION_SECRET;
  if (!endpoint || !secret) return null;

  try {
    const { createHmac, randomUUID } = await import("node:crypto");
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomUUID();
    const pathname = new URL(endpoint).pathname;
    const signature = createHmac("sha256", secret)
      .update(`${timestamp}.${nonce}.GET.${pathname}`)
      .digest("hex");

    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        "x-ekhaya-timestamp": timestamp,
        "x-ekhaya-nonce": nonce,
        "x-ekhaya-signature": signature,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const payload = await response.json() as { product?: string; generatedAt?: string; health?: string; summary?: HubSummary["summary"] };
    if (payload.product !== "ekhaya-hub" || !payload.generatedAt || !payload.summary) return null;
    return {
      generatedAt: payload.generatedAt,
      health: payload.health === "healthy" ? "healthy" : "degraded",
      summary: payload.summary,
    };
  } catch {
    return null;
  }
}

export type HubMerchant = {
  id: string;
  name: string;
  email: string | null;
  emailVerified: boolean;
  registeredAt: string;
  accountStatus: string;
  lastActivityAt: string | null;
  plan: string;
  subscriptionStatus: string;
  subscriptionPeriodEnd: string | null;
  subscriptionHistory: Array<{
    id: string;
    plan: string;
    status: string;
    provider: string | null;
    currentPeriodStart: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
    createdAt: string;
    payments: Array<{id:string;provider:string;amount:number;currency:string;status:string;createdAt:string;updatedAt:string}>;
  }>;
  stores: Array<{
    id: string;
    name: string;
    slug: string;
    status: string;
    createdAt: string;
    productCount: number;
    canRestore: boolean;
    domains: Array<{domain:string;verificationStatus:string;sslStatus:string}>;
  }>;
};

export type HubMerchantPage = {
  merchants: HubMerchant[];
  totalCount: number;
  page: number;
  pageSize: number;
  truncated: boolean;
  generatedAt: string;
};

export type HubMerchantQuery = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  plan?: string;
  merchantId?: string;
};

export async function getHubMerchants(query: HubMerchantQuery = {}): Promise<HubMerchantPage | null> {
  const endpoint = process.env.EKHAYA_HUB_MERCHANTS_URL;
  const secret = process.env.EKHAYA_HUB_INTEGRATION_SECRET;
  if (!endpoint || !secret) return null;

  try {
    const { createHmac, randomUUID } = await import("node:crypto");
    const url = new URL(endpoint);
    if (query.page) url.searchParams.set("page", String(query.page));
    if (query.pageSize) url.searchParams.set("pageSize", String(query.pageSize));
    if (query.search) url.searchParams.set("q", query.search);
    if (query.status) url.searchParams.set("status", query.status);
    if (query.plan) url.searchParams.set("plan", query.plan);
    if (query.merchantId) url.searchParams.set("merchantId", query.merchantId);

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomUUID();
    const canonicalPath = `${url.pathname}${url.search}`;
    const signature = createHmac("sha256", secret)
      .update(`${timestamp}.${nonce}.GET.${canonicalPath}`)
      .digest("hex");

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "x-ekhaya-timestamp": timestamp,
        "x-ekhaya-nonce": nonce,
        "x-ekhaya-signature": signature,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return null;
    const payload = await response.json() as {
      product?: string;
      generatedAt?: string;
      totalCount?: number;
      page?: number;
      pageSize?: number;
      truncated?: boolean;
      merchants?: HubMerchant[];
    };
    if (payload.product !== "ekhaya-hub" || !payload.generatedAt || !Array.isArray(payload.merchants)) return null;
    return {
      merchants: payload.merchants,
      totalCount: payload.totalCount ?? payload.merchants.length,
      page: payload.page ?? query.page ?? 1,
      pageSize: payload.pageSize ?? query.pageSize ?? 25,
      truncated: Boolean(payload.truncated),
      generatedAt: payload.generatedAt,
    };
  } catch {
    return null;
  }
}

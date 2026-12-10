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

export async function getPriceCheckerSummary(): Promise<PriceCheckerSummary | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !(process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)) return null;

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

export type HubSummary = {
  generatedAt: string;
  health: "healthy" | "degraded";
  summary: {
    merchantCount: number;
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

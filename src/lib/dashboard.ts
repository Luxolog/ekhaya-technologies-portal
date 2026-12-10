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
  partners: number;
  activePartners: number;
  referrals: number;
  creditAllocations: number;
  creditsAllocated: number;
  creditsAvailable: number;
  creditsConsumed: number;
  usageRequestsToday: number;
};

export async function getPriceCheckerSummary(actorUserId: string): Promise<PriceCheckerSummary | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  try {
    const admin = createAdminClient();
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const [allProfiles, activeProfiles, suspendedProfiles, allSubscriptions, activeSubscriptions, pastDueSubscriptions, connections, partners, activePartners, referrals, allocations, usage] = await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }),
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("account_status", "active"),
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("account_status", "suspended"),
      admin.from("subscriptions").select("id", { count: "exact", head: true }),
      admin.from("subscriptions").select("id", { count: "exact", head: true }).eq("status", "active"),
      admin.from("subscriptions").select("id", { count: "exact", head: true }).eq("status", "past_due"),
      admin.from("marketplace_connections").select("id", { count: "exact", head: true }),
      admin.from("partner_programs").select("id", { count: "exact", head: true }),
      admin.from("partner_programs").select("id", { count: "exact", head: true }).eq("status", "active"),
      admin.from("partner_referrals").select("id", { count: "exact", head: true }),
      admin.from("search_credit_allocations").select("credits_allocated,credits_available,credits_consumed"),
      admin.from("api_usage_ledger").select("id", { count: "exact", head: true }).gte("created_at", today.toISOString()),
    ]);
    if ([allProfiles, activeProfiles, suspendedProfiles, allSubscriptions, activeSubscriptions, pastDueSubscriptions, connections, partners, activePartners, referrals, allocations, usage].some(result => result.error)) return null;
    await admin.from("portal_audit_events").insert({
      actor_user_id: actorUserId,
      action: "dashboard.viewed",
      target_type: "owner_portal",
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
      partners: partners.count ?? 0,
      activePartners: activePartners.count ?? 0,
      referrals: referrals.count ?? 0,
      creditAllocations: allocations.data?.length ?? 0,
      creditsAllocated: (allocations.data ?? []).reduce((sum,row)=>sum+Number(row.credits_allocated??0),0),
      creditsAvailable: (allocations.data ?? []).reduce((sum,row)=>sum+Number(row.credits_available??0),0),
      creditsConsumed: (allocations.data ?? []).reduce((sum,row)=>sum+Number(row.credits_consumed??0),0),
      usageRequestsToday: usage.count ?? 0,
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
    subscriptionPayments?: {
      succeededCount: number;
      pendingCount: number;
      failedCount: number;
      confirmedRevenueZar: number;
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
  stores: Array<{
    id: string;
    name: string;
    slug: string;
    status: string;
    createdAt: string;
    productCount: number;
    domains: Array<{domain:string;verificationStatus:string;sslStatus:string}>;
  }>;
};

export async function getHubMerchants(filters:{page?:number;pageSize?:number;q?:string;status?:string;plan?:string;merchantId?:string}={}): Promise<{ merchants: HubMerchant[]; totalCount: number; page:number; pageSize:number; generatedAt: string } | null> {
  const endpoint = process.env.EKHAYA_HUB_MERCHANTS_URL;
  const secret = process.env.EKHAYA_HUB_INTEGRATION_SECRET;
  if (!endpoint || !secret) return null;
  try {
    const { createHmac, randomUUID } = await import("node:crypto");
    const url = new URL(endpoint);
    const params = new URLSearchParams();
    params.set("page",String(filters.page??1));
    params.set("pageSize",String(filters.pageSize??25));
    if(filters.q)params.set("q",filters.q);
    if(filters.status)params.set("status",filters.status);
    if(filters.plan)params.set("plan",filters.plan);
    if(filters.merchantId)params.set("merchantId",filters.merchantId);
    url.search=params.toString();
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomUUID();
    const signature = createHmac("sha256", secret).update(`${timestamp}.${nonce}.GET.${url.pathname}${url.search}`).digest("hex");
    const response = await fetch(url, {
      method: "GET",
      headers: { "x-ekhaya-timestamp": timestamp, "x-ekhaya-nonce": nonce, "x-ekhaya-signature": signature },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) return null;
    const payload = await response.json() as { product?: string; generatedAt?: string; totalCount?: number; page?:number; pageSize?:number; merchants?: HubMerchant[] };
    if (payload.product !== "ekhaya-hub" || !payload.generatedAt || !Array.isArray(payload.merchants)) return null;
    return { merchants: payload.merchants, totalCount: payload.totalCount ?? 0, page:payload.page??1, pageSize:payload.pageSize??25, generatedAt: payload.generatedAt };
  } catch {
    return null;
  }
}


export type PosSummary = {
  generatedAt: string;
  health: "healthy" | "degraded";
  summary: {
    businessCount: number;
    activeBusinessCount: number;
    suspendedBusinessCount: number;
    productCount: number;
    lowStockProductCount: number;
    outOfStockProductCount: number;
    paidTransactionCount: number;
    allTimeSales: number | string;
    activeSubscriptions: number;
    pastDueSubscriptions: number;
    gracePeriodBusinesses: number;
    freeAllowanceBusinesses: number;
    freePaidRecordsUsed: number;
    draftTransactions: number;
    voidTransactions: number;
    salesToday: number | string;
    transactionsToday: number;
    salesThisMonth: number | string;
    transactionsThisMonth: number;
    paymentMethodDistribution: Array<Record<string, number | string>>;
    salesTrend: Array<Record<string, number | string>>;
  };
};

export async function getPosSummary(): Promise<PosSummary | null> {
  const endpoint = process.env.EKHAYA_POS_SUMMARY_URL;
  const secret = process.env.EKHAYA_POS_INTEGRATION_SECRET;
  if (!endpoint || !secret) return null;
  try {
    const { createHmac, randomUUID } = await import("node:crypto");
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomUUID();
    const pathname = new URL(endpoint).pathname;
    const signature = createHmac("sha256", secret).update(`${timestamp}.${nonce}.GET.${pathname}`).digest("hex");
    const response = await fetch(endpoint, {
      method: "GET",
      headers: { "x-ekhaya-timestamp": timestamp, "x-ekhaya-nonce": nonce, "x-ekhaya-signature": signature },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const payload = await response.json() as { product?: string; generatedAt?: string; health?: string; summary?: PosSummary["summary"] };
    if (payload.product !== "ekhaya-pos" || !payload.generatedAt || !payload.summary) return null;
    return { generatedAt: payload.generatedAt, health: payload.health === "healthy" ? "healthy" : "degraded", summary: payload.summary };
  } catch {
    return null;
  }
}


export type PosBusiness = {
  id:string;
  name:string;
  ownerUserId:string;
  ownerName:string;
  ownerEmail:string;
  registeredAt:string;
  freePaidRecordsUsed:number;
  subscriptionStatus:string|null;
  subscriptionPlan:string|null;
  productCount:number;
  paidTransactionCount:number;
  recordedSales:number|string;
};
export async function getPosBusinesses(filters:{page?:number;pageSize?:number;q?:string}={}):Promise<{businesses:PosBusiness[];totalCount:number;page:number;pageSize:number;generatedAt:string}|null>{
 const endpoint=process.env.EKHAYA_POS_BUSINESSES_URL;
 const secret=process.env.EKHAYA_POS_INTEGRATION_SECRET;
 if(!endpoint||!secret)return null;
 try{
  const {createHmac,randomUUID}=await import("node:crypto");
  const url=new URL(endpoint);const params=new URLSearchParams();
  params.set("page",String(filters.page??1));params.set("pageSize",String(filters.pageSize??25));if(filters.q)params.set("q",filters.q);url.search=params.toString();
  const timestamp=Math.floor(Date.now()/1000).toString();const nonce=randomUUID();
  const signature=createHmac("sha256",secret).update(`${timestamp}.${nonce}.GET.${url.pathname}${url.search}`).digest("hex");
  const response=await fetch(url,{method:"GET",headers:{"x-ekhaya-timestamp":timestamp,"x-ekhaya-nonce":nonce,"x-ekhaya-signature":signature},cache:"no-store",signal:AbortSignal.timeout(10000)});
  if(!response.ok)return null;
  const payload=await response.json() as {product?:string;generatedAt?:string;totalCount?:number;page?:number;pageSize?:number;businesses?:PosBusiness[]};
  if(payload.product!=="ekhaya-pos"||!payload.generatedAt||!Array.isArray(payload.businesses))return null;
  return {businesses:payload.businesses,totalCount:payload.totalCount??0,page:payload.page??1,pageSize:payload.pageSize??25,generatedAt:payload.generatedAt};
 }catch{return null;}
}

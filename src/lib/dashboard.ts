import "server-only";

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

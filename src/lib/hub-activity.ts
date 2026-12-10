import "server-only";
import { createHmac, randomUUID } from "node:crypto";

export type HubActivityFilters = {
  page?: number;
  pageSize?: number;
  q?: string;
  category?: string;
  outcome?: string;
  merchantId?: string;
  storeId?: string;
  from?: string;
  to?: string;
};

export type HubActivityEvent = {
  id:string;
  event_type:string;
  event_category:string;
  actor_type:string;
  actor_id:string|null;
  merchant_id:string|null;
  store_id:string|null;
  target_type:string;
  target_id:string|null;
  description:string;
  outcome:string;
  correlation_id:string|null;
  safe_metadata:Record<string,unknown>;
  created_at:string;
  merchantName:string;
  storeName:string;
};

export type HubActivityResponse = {
  generatedAt:string;
  totalCount:number;
  page:number;
  pageSize:number;
  metrics:{
    today:number;
    thisWeek:number;
    merchantRegistrations:number;
    storePublishing:number;
    domainEvents:number;
    subscriptionEvents:number;
    failedOperations:number;
  };
  events:HubActivityEvent[];
};

export async function getHubActivity(filters:HubActivityFilters={}):Promise<HubActivityResponse|null>{
  const base=process.env.EKHAYA_HUB_ACTIVITY_URL;
  const secret=process.env.EKHAYA_HUB_INTEGRATION_SECRET;
  if(!base||!secret)return null;
  try{
    const url=new URL(base);
    const params=new URLSearchParams();
    params.set("page",String(filters.page??1));
    params.set("pageSize",String(filters.pageSize??25));
    if(filters.category)params.set("category",filters.category);
    if(filters.outcome)params.set("outcome",filters.outcome);
    if(filters.merchantId)params.set("merchantId",filters.merchantId);
    if(filters.storeId)params.set("storeId",filters.storeId);
    if(filters.from)params.set("from",filters.from);
    if(filters.to)params.set("to",filters.to);
    if(filters.q)params.set("q",filters.q);
    url.search=params.toString();
    const timestamp=Math.floor(Date.now()/1000).toString();
    const nonce=randomUUID();
    const signature=createHmac("sha256",secret).update(`${timestamp}.${nonce}.GET.${url.pathname}${url.search}`).digest("hex");
    const response=await fetch(url,{method:"GET",headers:{"x-ekhaya-timestamp":timestamp,"x-ekhaya-nonce":nonce,"x-ekhaya-signature":signature},cache:"no-store",signal:AbortSignal.timeout(10000)});
    if(!response.ok)return null;
    const payload=await response.json() as {product?:string;generatedAt?:string;totalCount?:number;page?:number;pageSize?:number;metrics?:HubActivityResponse["metrics"];events?:HubActivityEvent[]};
    if(payload.product!=="ekhaya-hub"||!payload.generatedAt||!payload.metrics||!Array.isArray(payload.events))return null;
    return {generatedAt:payload.generatedAt,totalCount:payload.totalCount??0,page:payload.page??1,pageSize:payload.pageSize??25,metrics:payload.metrics,events:payload.events};
  }catch{return null;}
}

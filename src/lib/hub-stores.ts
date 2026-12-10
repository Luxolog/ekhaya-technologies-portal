import "server-only";
import {createHmac,randomUUID} from "node:crypto";
export type HubStore={id:string;merchantId:string;merchantName:string;name:string;slug:string;status:string;createdAt:string;productCount:number;domains:Array<{domain:string;verificationStatus:string;sslStatus:string}>};
export async function getHubStores(filters:{page?:number;pageSize?:number;q?:string;status?:string}={}):Promise<{stores:HubStore[];totalCount:number;page:number;pageSize:number;generatedAt:string}|null>{
 const base=process.env.EKHAYA_HUB_STORES_URL,secret=process.env.EKHAYA_HUB_INTEGRATION_SECRET;if(!base||!secret)return null;
 try{
  const url=new URL(base),params=new URLSearchParams();params.set("page",String(filters.page??1));params.set("pageSize",String(filters.pageSize??25));if(filters.q)params.set("q",filters.q);if(filters.status)params.set("status",filters.status);url.search=params.toString();
  const timestamp=Math.floor(Date.now()/1000).toString(),nonce=randomUUID(),signature=createHmac("sha256",secret).update(`${timestamp}.${nonce}.GET.${url.pathname}${url.search}`).digest("hex");
  const response=await fetch(url,{headers:{"x-ekhaya-timestamp":timestamp,"x-ekhaya-nonce":nonce,"x-ekhaya-signature":signature},cache:"no-store",signal:AbortSignal.timeout(10000)});
  if(!response.ok)return null;const payload=await response.json() as {product?:string;generatedAt?:string;totalCount?:number;page?:number;pageSize?:number;stores?:HubStore[]};
  if(payload.product!=="ekhaya-hub"||!payload.generatedAt||!Array.isArray(payload.stores))return null;
  return {stores:payload.stores,totalCount:payload.totalCount??0,page:payload.page??1,pageSize:payload.pageSize??25,generatedAt:payload.generatedAt};
 }catch{return null;}
}

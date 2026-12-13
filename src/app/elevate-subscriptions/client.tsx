"use client";
import { useEffect, useMemo, useState } from "react";

type Customer = {
  owner_user_id:string; full_name:string|null; email:string|null; email_verified_at:string|null;
  registered_at:string; business_name:string|null; website_url:string|null; subscription_id:string|null;
  package_type:string|null; subscription_status:string|null; monthly_amount_zar:string|number|null;
  current_period_end:string|null; cancel_at_period_end:boolean; legacy_plan_code:string|null;
  modules:string[]; owner_suspended:boolean; suspension_reason:string|null;
};
type Data={customers:Customer[];summary:Record<string,string|number>;generatedAt:string};
const money=(v:unknown)=>new Intl.NumberFormat("en-ZA",{style:"currency",currency:"ZAR"}).format(Number(v)||0);
const date=(v:string|null)=>v?new Date(v).toLocaleDateString("en-ZA"):"—";
const panel:React.CSSProperties={background:"#fff",border:"1px solid #dce5ed",borderRadius:12,padding:18};
const muted:React.CSSProperties={color:"#71849a",fontSize:12};
export default function ElevateSubscriptionsClient(){
 const [data,setData]=useState<Data|null>(null),[error,setError]=useState(""),[query,setQuery]=useState(""),[reason,setReason]=useState(""),[busy,setBusy]=useState("");
 const load=async()=>{setError("");const r=await fetch("/api/owner/elevate-subscriptions",{cache:"no-store"});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Unable to load Elevate subscriptions.");setData(d);};
 useEffect(()=>{void load().catch(e=>setError(e instanceof Error?e.message:"Unable to load records."));},[]);
 const customers=useMemo(()=>data?.customers.filter(c=>[c.full_name,c.email,c.business_name,c.owner_user_id].some(v=>(v||"").toLowerCase().includes(query.toLowerCase())))??[],[data,query]);
 async function act(c:Customer,action:"suspend"|"restore"){
  if(reason.trim().length<5){setError("Enter a reason of at least five characters.");return;}
  if(!window.confirm((action==="suspend"?"Suspend":"Restore")+" Elevate access for "+(c.business_name||c.email||c.owner_user_id)+"? Hub, POS and Price Checker access will not change."))return;
  setBusy(c.owner_user_id);setError("");
  try{const r=await fetch("/api/owner/elevate-subscriptions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ownerUserId:c.owner_user_id,action,reason})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Action failed.");setReason("");await load();}
  catch(e){setError(e instanceof Error?e.message:"Action failed.");}finally{setBusy("");}
 }
 return <main style={{maxWidth:1440,margin:"28px auto",padding:24,color:"#10243a"}}>
  <header style={{marginBottom:22}}><div style={muted}>MASTER CONTROL CENTRE · EKHAYA ELEVATE</div><h1 style={{fontSize:30,margin:"8px 0"}}>Elevate subscriptions & access</h1><p style={muted}>Live Elevate records from the dedicated subscription database. Owner actions affect Elevate only.</p></header>
  {error&&<div role="alert" style={{...panel,borderColor:"#e6baba",color:"#963737",marginBottom:14}}>{error}</div>}
  {data&&<section style={{display:"grid",gap:16}}>
   <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12}}>
    {[["Registered customers",data.summary.registered_customers],["Verified",data.summary.verified_customers],["Unverified",data.summary.unverified_customers],["Active subscriptions",data.summary.active_subscriptions],["Needs attention",data.summary.attention_subscriptions],["Active monthly revenue",money(data.summary.active_monthly_revenue)]].map(([k,v])=><article key={String(k)} style={panel}><div style={muted}>{k}</div><div style={{fontSize:24,fontWeight:800,marginTop:8}}>{v??"—"}</div></article>)}
   </div>
   <section style={{...panel,display:"grid",gap:9}}><label style={{fontSize:13,fontWeight:700}}>Reason for owner access action (required)</label><input value={reason} onChange={e=>setReason(e.target.value)} maxLength={500} placeholder="Reason for suspension or restoration" style={{padding:11,border:"1px solid #dce5ed",borderRadius:8}}/><label style={{fontSize:13,fontWeight:700}}>Search customers</label><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search business, name, email or user ID" style={{padding:11,border:"1px solid #dce5ed",borderRadius:8}}/></section>
   <section style={{...panel,overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:13,minWidth:1050}}><thead><tr>{["Customer / business","Email","Verified","Registered","Modules / legacy","Status","Monthly","Period end","Owner access","Action"].map(k=><th key={k} style={{textAlign:"left",padding:11,background:"#10243a",color:"#fff",whiteSpace:"nowrap"}}>{k}</th>)}</tr></thead><tbody>{customers.map(c=><tr key={c.owner_user_id}><td style={{padding:11,borderBottom:"1px solid #edf1f5"}}><b>{c.business_name||c.full_name||"Elevate customer"}</b><div style={muted}>{c.email||c.owner_user_id}</div>{c.website_url&&<div style={muted}>{c.website_url}</div>}</td><td style={{padding:11,borderBottom:"1px solid #edf1f5"}}>{c.email||"—"}</td><td style={{padding:11,borderBottom:"1px solid #edf1f5"}}>{c.email_verified_at?"Yes":"No"}</td><td style={{padding:11,borderBottom:"1px solid #edf1f5"}}>{date(c.registered_at)}</td><td style={{padding:11,borderBottom:"1px solid #edf1f5"}}>{c.modules?.length?c.modules.join(", "):c.legacy_plan_code||"Free / legacy"}</td><td style={{padding:11,borderBottom:"1px solid #edf1f5"}}>{c.subscription_status||"No modular subscription"}{c.cancel_at_period_end?" · cancellation scheduled":""}</td><td style={{padding:11,borderBottom:"1px solid #edf1f5"}}>{c.monthly_amount_zar==null?"—":money(c.monthly_amount_zar)}</td><td style={{padding:11,borderBottom:"1px solid #edf1f5"}}>{date(c.current_period_end)}</td><td style={{padding:11,borderBottom:"1px solid #edf1f5"}}>{c.owner_suspended?"Suspended":"Allowed"}</td><td style={{padding:11,borderBottom:"1px solid #edf1f5"}}><button disabled={!!busy||reason.trim().length<5} onClick={()=>void act(c,c.owner_suspended?"restore":"suspend")} style={{padding:"8px 10px",borderRadius:7,border:"1px solid #dce5ed",background:c.owner_suspended?"#eaf7f0":"#fff5f5",color:c.owner_suspended?"#176b48":"#963737",fontWeight:700}}>{busy===c.owner_user_id?"Saving…":c.owner_suspended?"Restore Elevate":"Suspend Elevate"}</button></td></tr>)}</tbody></table>{!customers.length&&<p style={muted}>No matching Elevate customers.</p>}</section>
   <p style={muted}>Data generated {new Date(data.generatedAt).toLocaleString("en-ZA")}. This dashboard does not modify Hub, POS or Price Checker subscriptions.</p>
  </section>}
 </main>;
}

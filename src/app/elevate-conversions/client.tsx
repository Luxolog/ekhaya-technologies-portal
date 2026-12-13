"use client";
import { useCallback, useEffect, useState } from "react";

type Prospect = {
  id: string; name?: string; email?: string; contact_person?: string;
  website_url?: string; phone?: string; stage?: string; created_at?: string;
};
type Conversion = { id?: string; source_prospect_id?: string; status?: string; failure_code?: string | null; matched_auth_user_id?: string | null; provisioned_store_id?: string | null };
export default function ElevateConversionsClient() {
  const [prospects,setProspects]=useState<Prospect[]>([]);
  const [results,setResults]=useState<Record<string,Conversion>>({});
  const [busy,setBusy]=useState("");
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [hubStatusAvailable,setHubStatusAvailable]=useState(false);
  const load=useCallback(async()=>{
    setError("");
    try {
      const r=await fetch("/api/owner/elevate-conversions",{cache:"no-store"});
      const d=await r.json();
      if(!r.ok) throw new Error(d.error||"Unable to load prospects.");
      setProspects(Array.isArray(d.prospects)?d.prospects:[]);
      setHubStatusAvailable(d.hubStatusAvailable===true);
      const mapped:Record<string,Conversion>={};
      for(const item of (Array.isArray(d.conversions)?d.conversions:[]) as Conversion[]){if(item.source_prospect_id)mapped[item.source_prospect_id]=item;}
      setResults(mapped);
    } catch(e) { setError(e instanceof Error?e.message:"Unable to load prospects."); }
  },[]);
  useEffect(()=>{void load();},[load]);
  async function convert(id:string) {
    setBusy(id);setError("");setNotice("");
    try {
      const r=await fetch("/api/owner/elevate-conversions",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prospectId:id})});
      const d=await r.json();
      if(!r.ok) throw new Error(d.error||"Conversion request failed.");
      if(d.conversion) setResults(prev=>({...prev,[id]:d.conversion}));
      setNotice("Prospect handed to Hub. Current state: "+(d.conversion?.status||"received")+"."+(d.crmSync==="pending_retry"?" Hub store is safe; Elevate CRM stage update will retry when you submit this handoff again.":d.crmSync==="synced"?" Elevate CRM updated to Converted.":""));
    } catch(e) { setError(e instanceof Error?e.message:"Conversion request failed."); }
    finally { setBusy(""); }
  }
  return <main style={{maxWidth:1200,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
    <header style={{marginBottom:24}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA ELEVATE</p><h1 style={{fontSize:30,margin:"8px 0"}}>Prospect conversion</h1><p style={{color:"#8da4bb"}}>Owner-authorized handoff from Elevate CRM to the existing Ekhaya Hub signup and merchant workflow. This does not create passwords, verify email or bypass subscriptions.</p></header>
    {error&&<p role="alert" className="notice">{error}</p>}{notice&&<p role="status" className="notice">{notice}</p>}
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}><span style={{color:"#8da4bb"}}>{prospects.length} latest active prospects</span><button onClick={()=>void load()} style={button}>Refresh</button></div>
    <section className="panel" style={{overflowX:"auto"}}>
      <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}>
        <thead><tr>{["Business / contact","Email","Website","CRM stage","Hub handoff","Action"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead>
        <tbody>{prospects.map(p=>{const c=results[p.id];return <tr key={p.id}>
          <td style={td}><strong>{p.name||"Unnamed prospect"}</strong><div style={{color:"#8da4bb"}}>{p.contact_person||"Contact not recorded"}</div></td>
          <td style={td}>{p.email||"Not supplied"}</td><td style={td}>{p.website_url||"—"}</td><td style={td}>{(p.stage||"new_lead").replaceAll("_"," ")}</td>
          <td style={td}>{c?.status||(hubStatusAvailable?"Not yet handed off":"Hub status unavailable")}{c?.failure_code?<div style={{color:"#e9c27a"}}>{c.failure_code.replaceAll("_"," ")}</div>:null}{c?.provisioned_store_id?<div style={{color:"#43d6c5"}}>Store provisioned · draft</div>:null}</td>
          <td style={td}><button disabled={!!busy} onClick={()=>void convert(p.id)} style={{...button,opacity:busy?0.6:1}}>{busy===p.id?"Sending…":"Send to Hub"}</button></td>
        </tr>;})}</tbody>
      </table>
      {!prospects.length?<p className="notice">No active Elevate prospects were returned.</p>:null}
    </section>
  </main>;
}
const button={padding:"10px 14px",border:0,borderRadius:8,background:"#43d6c5",color:"#07131f",fontWeight:700,cursor:"pointer"};
const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

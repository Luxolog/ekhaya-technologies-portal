import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { getHubActivity } from "@/lib/hub-activity";

type SearchParams=Promise<{page?:string;q?:string;category?:string;outcome?:string;merchantId?:string;storeId?:string;from?:string;to?:string}>;

export default async function ActivityPage({searchParams}:{searchParams:SearchParams}){
  await requirePortalOwner();
  const p=await searchParams;
  const page=Math.max(1,Number.parseInt(p.page??"1",10)||1);
  const data=await getHubActivity({page,pageSize:25,q:p.q,category:p.category,outcome:p.outcome,merchantId:p.merchantId,storeId:p.storeId,from:p.from,to:p.to});
  const query=(next:number)=>{
    const s=new URLSearchParams();
    for(const key of ["q","category","outcome","merchantId","storeId","from","to"] as const)if(p[key])s.set(key,p[key]!);
    s.set("page",String(next));
    return `/activity?${s.toString()}`;
  };
  return <main style={{maxWidth:1440,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
    <header style={{margin:"24px 0"}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA HUB · CENTRAL OVERSIGHT</p><h1 style={{fontSize:30,margin:"8px 0"}}>Hub activity centre</h1><p style={{color:"#8da4bb"}}>Genuine merchant, store, product, domain, subscription and customer-enquiry events from Hub&apos;s source database.</p></header>
    {!data?<section className="panel"><p className="notice">Hub activity is unavailable. Confirm the activity migration has been applied to the Hub development database and the signed activity endpoint is configured.</p></section>:<>
      <section className="panel" style={{marginBottom:18}}><strong style={{color:"#43d6c5"}}>Connected</strong><span style={{color:"#8da4bb",marginLeft:12}}>Source updated {new Date(data.generatedAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} · {data.totalCount} matching events</span></section>
      <section className="grid">
        {[
          ["Activities today",data.metrics.today],["Activities this week",data.metrics.thisWeek],["Merchant registrations",data.metrics.merchantRegistrations],["Store publishing",data.metrics.storePublishing],["Domain events",data.metrics.domainEvents],["Subscription events",data.metrics.subscriptionEvents],["Failed operations",data.metrics.failedOperations]
        ].map(([label,value])=><article className="panel" key={String(label)}><div className="metric-label">{label}</div><div className="metric-value">{value}</div></article>)}
      </section>
      <form method="get" style={{display:"flex",gap:10,flexWrap:"wrap",margin:"22px 0"}}>
        <input name="q" defaultValue={p.q??""} placeholder="Search event description or type" style={field}/>
        <select name="category" defaultValue={p.category??""} style={field}><option value="">All categories</option>{["merchant","store","product","domain","subscription","customer"].map(x=><option key={x} value={x}>{x}</option>)}</select>
        <select name="outcome" defaultValue={p.outcome??""} style={field}><option value="">All outcomes</option><option value="success">Success</option><option value="failure">Failure</option></select>
        <input name="merchantId" defaultValue={p.merchantId??""} placeholder="Merchant ID (optional)" style={field}/>
        <input name="storeId" defaultValue={p.storeId??""} placeholder="Store ID (optional)" style={field}/>
        <input name="from" type="date" defaultValue={p.from??""} style={field}/>
        <input name="to" type="date" defaultValue={p.to??""} style={field}/>
        <button type="submit" style={submit}>Filter activity</button><Link href="/activity" style={{alignSelf:"center",color:"#8da4bb"}}>Clear</Link>
      </form>
      <section className="panel" style={{overflowX:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}>
          <thead><tr>{["Activity","Category","Merchant","Store","Outcome","Date and time"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead>
          <tbody>{data.events.map(event=><tr key={event.id}>
            <td style={td}><strong>{event.description}</strong><div style={{color:"#8da4bb",fontSize:11}}>{event.event_type} · {event.target_type}{event.target_id? ` · ${event.target_id}`:""}</div></td>
            <td style={td}>{event.event_category}</td><td style={td}>{event.merchantName}</td><td style={td}>{event.storeName}</td>
            <td style={td}><span style={{color:event.outcome==="success"?"#43d6c5":"#f29b83"}}>{event.outcome}</span></td>
            <td style={td}>{new Date(event.created_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</td>
          </tr>)}</tbody>
        </table>
        {data.events.length===0?<p className="notice">No events match the selected filters.</p>:null}
      </section>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:16,color:"#8da4bb",fontSize:13}}>
        <span>Page {data.page} · {data.events.length} events displayed</span><div style={{display:"flex",gap:14}}>{data.page>1?<Link href={query(data.page-1)} style={{color:"#43d6c5"}}>Previous</Link>:null}{data.page*data.pageSize<data.totalCount?<Link href={query(data.page+1)} style={{color:"#43d6c5"}}>Next</Link>:null}</div>
      </div>
    </>}
  </main>;
}
const field={minWidth:170,padding:"11px 12px",border:"1px solid #294257",borderRadius:9,background:"#0b1b2a",color:"#f5f8fb"};
const submit={padding:"11px 15px",border:0,borderRadius:9,background:"#43d6c5",color:"#07131f",fontWeight:700,cursor:"pointer"};
const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

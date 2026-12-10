import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { getHubMerchants } from "@/lib/dashboard";

type SearchParams=Promise<{q?:string;status?:string;plan?:string;page?:string}>;

export default async function HubMerchantsPage({searchParams}:{searchParams:SearchParams}){
 await requirePortalOwner();
 const p=await searchParams;
 const page=Math.max(1,Number.parseInt(p.page??"1",10)||1);
 const data=await getHubMerchants({page,pageSize:25,q:p.q,status:p.status,plan:p.plan});
 const pageCount=Math.max(1,Math.ceil((data?.totalCount??0)/25));
 const pageUrl=(next:number)=>{const s=new URLSearchParams();if(p.q)s.set("q",p.q);if(p.status)s.set("status",p.status);if(p.plan)s.set("plan",p.plan);s.set("page",String(next));return `/hub-merchants?${s.toString()}`;};
 return <main style={{maxWidth:1440,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
  <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
  <header style={{margin:"24px 0"}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA HUB</p><h1 style={{fontSize:30,margin:"8px 0"}}>Hub merchants</h1><p style={{color:"#8da4bb"}}>Merchant and store oversight from Hub&apos;s source-of-truth database. Read-only access.</p></header>
  {!data?<section className="panel"><p className="notice">Hub merchant records are unavailable. Check the signed Hub integration and server-only credentials.</p></section>:<>
   <section className="grid">
    <article className="panel"><div className="metric-label">Total merchants</div><div className="metric-value">{data.totalCount}</div></article>
    <article className="panel"><div className="metric-label">Stores on this page</div><div className="metric-value">{data.merchants.reduce((n,m)=>n+m.stores.length,0)}</div></article>
    <article className="panel"><div className="metric-label">Published stores on this page</div><div className="metric-value">{data.merchants.reduce((n,m)=>n+m.stores.filter(s=>s.status==="published").length,0)}</div></article>
    <article className="panel"><div className="metric-label">Source updated</div><div className="metric-note">{new Date(data.generatedAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</div></article>
   </section>
   <form method="get" style={{display:"flex",gap:10,flexWrap:"wrap",margin:"22px 0"}}>
    <input name="q" defaultValue={p.q??""} placeholder="Search merchant, email or store" style={field}/>
    <select name="status" defaultValue={p.status??""} style={field}><option value="">All account statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select>
    <select name="plan" defaultValue={p.plan??""} style={field}><option value="">All plans</option>{["free","growth","business","scale"].map(x=><option key={x} value={x}>{x}</option>)}</select>
    <button type="submit" style={submit}>Apply filters</button><Link href="/hub-merchants" style={{alignSelf:"center",color:"#8da4bb"}}>Clear</Link>
   </form>
   <section className="panel" style={{overflowX:"auto"}}>
    <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}>
     <thead><tr>{["Merchant","Email verification","Plan / subscription","Stores","Products","Account","Last activity"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead>
     <tbody>{data.merchants.map(m=><tr key={m.id}>
      <td style={td}><Link href={`/hub-merchants/${m.id}`} style={{color:"#43d6c5",fontWeight:650}}>{m.name}</Link><div style={{color:"#8da4bb",fontSize:12}}>{m.email??"No email returned"}</div><div style={{color:"#71879b",fontSize:11}}>Joined {new Date(m.registeredAt).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</div></td>
      <td style={td}><span style={{color:m.emailVerified?"#43d6c5":"#e9c27a"}}>{m.emailVerified?"Verified":"Unverified"}</span></td>
      <td style={td}>{m.plan}<div style={{color:"#8da4bb",fontSize:12}}>{m.subscriptionStatus}</div></td>
      <td style={td}>{m.stores.length}<div style={{color:"#8da4bb",fontSize:12}}>{m.stores.filter(s=>s.status==="published").length} published</div></td>
      <td style={td}>{m.stores.reduce((n,s)=>n+s.productCount,0)}</td>
      <td style={td}><span style={{color:m.accountStatus==="active"?"#43d6c5":"#e9c27a"}}>{m.accountStatus}</span></td>
      <td style={td}>{m.lastActivityAt?new Date(m.lastActivityAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"}):"Not available"}</td>
     </tr>)}</tbody>
    </table>
    {data.merchants.length===0?<p className="notice">No merchants match these filters.</p>:null}
   </section>
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:16,color:"#8da4bb",fontSize:13}}><span>Page {data.page} of {pageCount} · 25 per page</span><div style={{display:"flex",gap:14}}>{data.page>1?<Link href={pageUrl(data.page-1)} style={{color:"#43d6c5"}}>Previous</Link>:null}{data.page<pageCount?<Link href={pageUrl(data.page+1)} style={{color:"#43d6c5"}}>Next</Link>:null}</div></div>
  </>}
 </main>;
}
const field={minWidth:180,padding:"11px 12px",border:"1px solid #294257",borderRadius:9,background:"#0b1b2a",color:"#f5f8fb"};
const submit={padding:"11px 15px",border:0,borderRadius:9,background:"#43d6c5",color:"#07131f",fontWeight:700,cursor:"pointer"};
const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

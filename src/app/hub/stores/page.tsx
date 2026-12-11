import Link from "next/link";
import {requirePortalOwner} from "@/lib/auth/owner";
import {getHubStores} from "@/lib/hub-stores";
type Params=Promise<{page?:string;q?:string;status?:string}>;
export default async function HubStoresPage({searchParams}:{searchParams:Params}){
 await requirePortalOwner();const p=await searchParams;const page=Math.max(1,Number.parseInt(p.page??"1",10)||1);const data=await getHubStores({page,pageSize:25,q:p.q,status:p.status});
 const pageCount=Math.max(1,Math.ceil((data?.totalCount??0)/25));const url=(n:number)=>{const s=new URLSearchParams();if(p.q)s.set("q",p.q);if(p.status)s.set("status",p.status);s.set("page",String(n));return `/hub/stores?${s.toString()}`;};
 return <main style={{maxWidth:1440,margin:"32px auto",padding:24,color:"#f5f8fb"}}><Link href="/hub" style={{color:"#43d6c5"}}>← Hub overview</Link><header style={{margin:"24px 0"}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA HUB</p><h1 style={{fontSize:30,margin:"8px 0"}}>Store directory</h1><p style={{color:"#8da4bb"}}>Read-only store, product and custom-domain status from Hub.</p></header>
 {!data?<section className="panel"><p className="notice">Hub stores are unavailable.</p></section>:<>
 <section className="panel" style={{marginBottom:18}}><strong>{data.totalCount} stores</strong><span style={{color:"#8da4bb",marginLeft:12}}>Updated {new Date(data.generatedAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</span></section>
 <form method="get" style={{display:"flex",gap:10,flexWrap:"wrap",margin:"18px 0"}}><input name="q" defaultValue={p.q??""} placeholder="Search store name" style={field}/><select name="status" defaultValue={p.status??""} style={field}><option value="">All statuses</option>{["draft","published","suspended","archived"].map(x=><option key={x} value={x}>{x}</option>)}</select><button type="submit" style={submit}>Filter</button><Link href="/hub/stores" style={{alignSelf:"center",color:"#8da4bb"}}>Clear</Link></form>
 <section className="panel" style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}><thead><tr>{["Store","Merchant","Status","Products","Custom domains","Created"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>{data.stores.map(s=><tr key={s.id}><td style={td}><strong>{s.name}</strong><div style={{color:"#8da4bb",fontSize:11}}>{s.slug}</div></td><td style={td}>{s.merchantName}<div style={{color:"#8da4bb",fontSize:11}}>{s.merchantId}</div></td><td style={td}>{s.status}</td><td style={td}>{s.productCount}</td><td style={td}>{s.domains.length?s.domains.map(d=><div key={d.domain}>{d.domain}<div style={{color:"#8da4bb",fontSize:11}}>DNS: {d.verificationStatus} · SSL: {d.sslStatus}</div></div>):"None"}</td><td style={td}>{new Date(s.createdAt).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</td></tr>)}</tbody></table>{data.stores.length===0?<p className="notice">No stores found.</p>:null}</section>
 <div style={{display:"flex",justifyContent:"space-between",marginTop:16,color:"#8da4bb"}}><span>Page {data.page} of {pageCount}</span><div style={{display:"flex",gap:14}}>{data.page>1?<Link href={url(data.page-1)} style={{color:"#43d6c5"}}>Previous</Link>:null}{data.page<pageCount?<Link href={url(data.page+1)} style={{color:"#43d6c5"}}>Next</Link>:null}</div></div>
 </>}
 </main>;
}
const field={minWidth:180,padding:"11px 12px",border:"1px solid #294257",borderRadius:9,background:"#0b1b2a",color:"#f5f8fb"};
const submit={padding:"11px 15px",border:0,borderRadius:9,background:"#43d6c5",color:"#07131f",fontWeight:700,cursor:"pointer"};
const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

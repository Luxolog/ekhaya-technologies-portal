import Link from "next/link";
import {requirePortalOwner} from "@/lib/auth/owner";
import {getPosBusinesses} from "@/lib/dashboard";
type Params=Promise<{page?:string;q?:string}>;
export default async function PosBusinessesPage({searchParams}:{searchParams:Params}){
 await requirePortalOwner();const p=await searchParams;const page=Math.max(1,Number.parseInt(p.page??"1",10)||1);
 const data=await getPosBusinesses({page,pageSize:25,q:p.q});
 const pageCount=Math.max(1,Math.ceil((data?.totalCount??0)/25));
 const pageUrl=(n:number)=>{const s=new URLSearchParams();if(p.q)s.set("q",p.q);s.set("page",String(n));return `/pos/businesses?${s.toString()}`;};
 return <main style={{maxWidth:1440,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
 <Link href="/pos" style={{color:"#43d6c5"}}>← POS overview</Link>
 <header style={{margin:"24px 0"}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA POS</p><h1 style={{fontSize:30,margin:"8px 0"}}>POS businesses</h1><p style={{color:"#8da4bb"}}>Read-only business and subscription oversight. No merchant sales or stock records can be changed here.</p></header>
 {!data?<section className="panel"><p className="notice">POS business directory is unavailable. Check the signed POS integration and replay-protection migration.</p></section>:<>
 <section className="panel" style={{marginBottom:18}}><strong>{data.totalCount} businesses</strong><span style={{color:"#8da4bb",marginLeft:12}}>Updated {new Date(data.generatedAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</span></section>
 <form method="get" style={{display:"flex",gap:10,margin:"18px 0"}}><input name="q" defaultValue={p.q??""} placeholder="Search business or owner" style={field}/><button type="submit" style={submit}>Search</button><Link href="/pos/businesses" style={{alignSelf:"center",color:"#8da4bb"}}>Clear</Link></form>
 <section className="panel" style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}>
 <thead><tr>{["Business","Owner","Subscription","Free allowance","Products","Paid transactions","Recorded sales","Registered"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead>
 <tbody>{data.businesses.map(b=><tr key={b.id}><td style={td}><strong>{b.name}</strong><div style={{color:"#8da4bb",fontSize:11}}>{b.id}</div></td><td style={td}>{b.ownerName}<div style={{color:"#8da4bb",fontSize:12}}>{b.ownerEmail}</div></td><td style={td}>{b.subscriptionPlan??"—"}<div style={{color:"#8da4bb",fontSize:12}}>{b.subscriptionStatus??"Not found"}</div></td><td style={td}>{b.freePaidRecordsUsed} / 5</td><td style={td}>{b.productCount}</td><td style={td}>{b.paidTransactionCount}</td><td style={td}>R{Number(b.recordedSales).toLocaleString("en-ZA",{minimumFractionDigits:2,maximumFractionDigits:2})}</td><td style={td}>{new Date(b.registeredAt).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</td></tr>)}</tbody></table>
 {data.businesses.length===0?<p className="notice">No businesses found.</p>:null}</section>
 <div style={{display:"flex",justifyContent:"space-between",marginTop:16,color:"#8da4bb"}}><span>Page {data.page} of {pageCount}</span><div style={{display:"flex",gap:14}}>{data.page>1?<Link href={pageUrl(data.page-1)} style={{color:"#43d6c5"}}>Previous</Link>:null}{data.page<pageCount?<Link href={pageUrl(data.page+1)} style={{color:"#43d6c5"}}>Next</Link>:null}</div></div>
 </>}
 </main>;
}
const field={minWidth:260,padding:"11px 12px",border:"1px solid #294257",borderRadius:9,background:"#0b1b2a",color:"#f5f8fb"};
const submit={padding:"11px 15px",border:0,borderRadius:9,background:"#43d6c5",color:"#07131f",fontWeight:700,cursor:"pointer"};
const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

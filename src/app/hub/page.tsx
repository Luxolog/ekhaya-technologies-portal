import Link from "next/link";
import {requirePortalOwner} from "@/lib/auth/owner";
import {getHubSummary} from "@/lib/dashboard";
function Metric({label,value}:{label:string;value:string|number}){return <article className="panel"><div className="metric-label">{label}</div><div className="metric-value">{value}</div></article>;}
export default async function HubOverview(){
 await requirePortalOwner();const data=await getHubSummary();
 return <main style={{maxWidth:1280,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
 <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link><header style={{margin:"24px 0"}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA HUB</p><h1 style={{fontSize:30,margin:"8px 0"}}>Platform overview</h1><p style={{color:"#8da4bb"}}>Merchant, store, product and subscription oversight from Hub&apos;s own database.</p></header>
 {!data?<section className="panel"><p className="notice">Hub summary is unavailable. Check the signed Hub integration.</p></section>:<>
 <section className="panel" style={{marginBottom:18}}><strong style={{color:data.health==="healthy"?"#43d6c5":"#e9c27a"}}>{data.health==="healthy"?"Connected":"Degraded"}</strong><span style={{color:"#8da4bb",marginLeft:12}}>Updated {new Date(data.generatedAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</span></section>
 <section className="grid">
 <Metric label="Merchants" value={data.summary.merchantCount}/><Metric label="Registrations today" value={data.summary.registrationsToday}/><Metric label="Stores" value={data.summary.storeCount}/><Metric label="Published stores" value={data.summary.publishedStoreCount}/><Metric label="Draft stores" value={data.summary.draftStoreCount}/><Metric label="Suspended stores" value={data.summary.suspendedStoreCount}/><Metric label="Products" value={data.summary.productCount}/><Metric label="Customer enquiries" value={data.summary.customerEnquiryCount}/>
 </section>
 <section className="activity" style={{marginTop:22}}><article className="panel"><h3>Merchant directory</h3><p className="notice">Search and filter merchants with source-side pagination.</p><Link href="/hub-merchants" style={{color:"#43d6c5"}}>Open merchants →</Link></article><article className="panel"><h3>Store directory</h3><p className="notice">Inspect publishing state, products, custom domains, DNS and SSL state.</p><Link href="/hub/stores" style={{color:"#43d6c5"}}>Open stores →</Link></article><article className="panel"><h3>Subscriptions</h3><p className="notice">Review Hub plan distribution and subscription lifecycle counts.</p><Link href="/hub/subscriptions" style={{color:"#43d6c5"}}>Open subscriptions →</Link></article></section>
 </>}
 </main>;
}

import Link from "next/link";
import {requirePortalOwner} from "@/lib/auth/owner";
import {getPriceCheckerSummary} from "@/lib/dashboard";
export default async function PriceCheckerUsage(){
 const {user}=await requirePortalOwner();const data=await getPriceCheckerSummary(user.id);
 return <main style={{maxWidth:1100,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
 <Link href="/price-checker" style={{color:"#43d6c5"}}>← Price Checker overview</Link>
 <header style={{margin:"24px 0"}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>PRICE CHECKER USAGE</p><h1 style={{fontSize:30,margin:"8px 0"}}>Usage overview</h1><p style={{color:"#8da4bb"}}>Counts from the Price Checker API usage ledger. No search terms, supplier details or private marketplace payloads are retrieved.</p></header>
 {!data?<section className="panel"><p className="notice">Usage data is unavailable.</p></section>:<section className="grid">
 <article className="panel"><div className="metric-label">API requests today</div><div className="metric-value">{data.usageRequestsToday}</div><div className="metric-note">Rows recorded since midnight UTC in api_usage_ledger.</div></article>
 <article className="panel"><div className="metric-label">Marketplace connections</div><div className="metric-value">{data.marketplaceConnections}</div><div className="metric-note">Connection records across supported marketplaces.</div></article><article className="panel"><div className="metric-label">Credits allocated</div><div className="metric-value">{data.creditsAllocated}</div></article><article className="panel"><div className="metric-label">Credits available</div><div className="metric-value">{data.creditsAvailable}</div></article><article className="panel"><div className="metric-label">Credits consumed</div><div className="metric-value">{data.creditsConsumed}</div></article><article className="panel"><div className="metric-label">Credit allocations</div><div className="metric-value">{data.creditAllocations}</div></article>
 </section>}
 <p className="notice" style={{marginTop:20}}>The current source schema records provider, action, request status and credits per API usage event. Credit totals above are summed from current search_credit_allocations records; the seven-day trend and detailed per-action breakdown remain outstanding.</p>
 </main>;
}

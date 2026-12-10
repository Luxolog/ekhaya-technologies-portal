import Link from "next/link";
import {requirePortalOwner} from "@/lib/auth/owner";
import {getPriceCheckerSummary} from "@/lib/price-checker-summary";
export default async function PriceCheckerUsage(){
 const {user}=await requirePortalOwner();const data=await getPriceCheckerSummary(user.id);
 return <main style={{maxWidth:1100,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
 <Link href="/price-checker" style={{color:"#43d6c5"}}>← Price Checker overview</Link>
 <header style={{margin:"24px 0"}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>PRICE CHECKER USAGE</p><h1 style={{fontSize:30,margin:"8px 0"}}>Usage overview</h1><p style={{color:"#8da4bb"}}>Aggregated counts from the Price Checker daily usage table and API usage ledger. No search terms, supplier details or private marketplace payloads are retrieved.</p></header>
 {!data?<section className="panel"><p className="notice">Usage data is unavailable.</p></section>:<>
 <section className="grid">
 <article className="panel"><div className="metric-label">API requests today</div><div className="metric-value">{data.usageRequestsToday}</div><div className="metric-note">Rows recorded since midnight UTC in api_usage_ledger.</div></article>
 <article className="panel"><div className="metric-label">Credits charged today</div><div className="metric-value">{data.creditsChargedToday}</div><div className="metric-note">Sum of credits_charged in today&apos;s ledger rows.</div></article>
 <article className="panel"><div className="metric-label">Product searches today</div><div className="metric-value">{data.productSearchesToday}</div><div className="metric-note">Sum of user_daily_usage.product_searches.</div></article>
 <article className="panel"><div className="metric-label">Live refreshes today</div><div className="metric-value">{data.liveRefreshesToday}</div></article>
 <article className="panel"><div className="metric-label">Cache hits today</div><div className="metric-value">{data.cacheHitsToday}</div></article>
 <article className="panel"><div className="metric-label">Marketplace connections</div><div className="metric-value">{data.marketplaceConnections}</div><div className="metric-note">Connection records across supported marketplaces.</div></article>
 </section>
 <p className="notice" style={{marginTop:20}}>Daily usage counters are aggregated across accounts. The seven-day trend and detailed per-action breakdown remain outstanding.</p>
 </>}
 </main>;
}

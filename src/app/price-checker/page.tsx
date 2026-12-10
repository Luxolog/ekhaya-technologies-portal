import Link from "next/link";
import {requirePortalOwner} from "@/lib/auth/owner";
import {getPriceCheckerSummary} from "@/lib/dashboard";
function Metric({label,value}:{label:string;value:string|number}){return <article className="panel"><div className="metric-label">{label}</div><div className="metric-value">{value}</div></article>;}
export default async function PriceCheckerOverview(){
 const {user}=await requirePortalOwner();const data=await getPriceCheckerSummary(user.id);
 return <main style={{maxWidth:1280,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
 <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
 <header style={{margin:"24px 0"}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA PRICE CHECKER</p><h1 style={{fontSize:30,margin:"8px 0"}}>Platform overview</h1><p style={{color:"#8da4bb"}}>Seller accounts, subscriptions, marketplace connections and recorded API usage from the existing Price Checker Supabase project.</p></header>
 {!data?<section className="panel"><p className="notice">Price Checker data is unavailable. Check the server-side Supabase connection.</p></section>:<>
 <section className="grid">
 <Metric label="Seller accounts" value={data.sellerAccounts}/><Metric label="Active sellers" value={data.activeSellerAccounts}/><Metric label="Suspended sellers" value={data.suspendedSellerAccounts}/><Metric label="Subscriptions" value={data.subscriptions}/><Metric label="Active subscriptions" value={data.activeSubscriptions}/><Metric label="Past-due subscriptions" value={data.pastDueSubscriptions}/><Metric label="Marketplace connections" value={data.marketplaceConnections}/><Metric label="Partner accounts" value={data.partners}/><Metric label="Active partners" value={data.activePartners}/><Metric label="Referrals" value={data.referrals}/><Metric label="Credits available" value={data.creditsAvailable}/><Metric label="API requests today" value={data.usageRequestsToday}/>
 </section>
 <section className="activity" style={{marginTop:22}}>
 <article className="panel"><h3>Seller directory</h3><p className="notice">Search and inspect seller accounts with paginated source data.</p><Link href="/sellers" style={{color:"#43d6c5"}}>Open sellers →</Link></article>
 <article className="panel"><h3>Usage oversight</h3><p className="notice">Inspect API request volume recorded by the Price Checker usage ledger. Search terms and supplier data are not exposed.</p><Link href="/price-checker/usage" style={{color:"#43d6c5"}}>Open usage →</Link></article>
 </section>
 </>}
 </main>;
}

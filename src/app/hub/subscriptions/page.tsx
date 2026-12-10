import Link from "next/link";
import {requirePortalOwner} from "@/lib/auth/owner";
import {getHubSummary} from "@/lib/dashboard";
export default async function HubSubscriptions(){
 await requirePortalOwner();const data=await getHubSummary();
 return <main style={{maxWidth:1100,margin:"32px auto",padding:24,color:"#f5f8fb"}}><Link href="/hub" style={{color:"#43d6c5"}}>← Hub overview</Link><header style={{margin:"24px 0"}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA HUB</p><h1 style={{fontSize:30,margin:"8px 0"}}>Merchant subscriptions</h1><p style={{color:"#8da4bb"}}>Hub subscription lifecycle counts, kept separate from other Ekhaya products.</p></header>
 {!data?<section className="panel"><p className="notice">Hub subscription data is unavailable.</p></section>:<><section className="grid">{Object.entries(data.summary.subscriptionCounts).map(([status,count])=><article className="panel" key={status}><div className="metric-label">{status}</div><div className="metric-value">{count}</div></article>)}</section><div className="section-head"><h2>Plan distribution</h2></div><section className="grid">{Object.entries(data.summary.planDistribution).map(([plan,count])=><article className="panel" key={plan}><div className="metric-label">{plan}</div><div className="metric-value">{count}</div></article>)}</section></>}
 </main>;
}

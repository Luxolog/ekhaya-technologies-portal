import Link from "next/link";
import {requirePortalOwner} from "@/lib/auth/owner";
import {getPosSummary} from "@/lib/dashboard";
function Metric({label,value}:{label:string;value:string|number}){return <article className="panel"><div className="metric-label">{label}</div><div className="metric-value">{value}</div></article>;}
export default async function PosSubscriptionsPage(){
 await requirePortalOwner();const data=await getPosSummary();
 return <main style={{maxWidth:1100,margin:"32px auto",padding:24,color:"#f5f8fb"}}><Link href="/pos" style={{color:"#43d6c5"}}>← POS overview</Link><header style={{margin:"24px 0"}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA POS</p><h1 style={{fontSize:30,margin:"8px 0"}}>POS subscriptions and allowances</h1><p style={{color:"#8da4bb"}}>The free plan permits five paid transaction records. Paid subscription pricing and merchant billing remain separate from sales recorded in POS.</p></header>
 {!data?<section className="panel"><p className="notice">POS subscription data is unavailable.</p></section>:<section className="grid">
 <Metric label="Businesses on free allowance" value={data.summary.freeAllowanceBusinesses}/><Metric label="Free paid records used" value={data.summary.freePaidRecordsUsed}/><Metric label="Active subscriptions" value={data.summary.activeSubscriptions}/><Metric label="Past-due subscriptions" value={data.summary.pastDueSubscriptions}/><Metric label="Businesses in grace period" value={data.summary.gracePeriodBusinesses}/><Metric label="Suspended businesses" value={data.summary.suspendedBusinessCount}/>
 </section>}
 </main>;
}

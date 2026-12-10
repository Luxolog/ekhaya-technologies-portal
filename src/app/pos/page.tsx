import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { getPosSummary } from "@/lib/dashboard";

function Metric({label,value,note}:{label:string;value:string|number;note?:string}) {
  return <article className="panel"><div className="metric-label">{label}</div><div className="metric-value">{value}</div>{note?<div className="metric-note">{note}</div>:null}</article>;
}

export default async function PosOverviewPage() {
  await requirePortalOwner();
  const data = await getPosSummary();
  return <main style={{maxWidth:1440,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
    <header style={{margin:"24px 0"}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA POS</p><h1 style={{fontSize:30,margin:"8px 0"}}>POS platform overview</h1><p style={{color:"#8da4bb"}}>Read-only oversight of businesses, recorded merchant sales, products, stock and subscriptions.</p></header>
    {!data?<section className="panel"><p className="notice">POS is not connected or its owner summary is unavailable. Configure the signed POS integration on the server and apply its replay-protection migration before testing.</p></section>:<>
      <section className="panel" style={{marginBottom:18,display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}><span><strong style={{color:"#43d6c5"}}>Connected</strong><span style={{color:"#8da4bb",marginLeft:12}}>Source updated {new Date(data.generatedAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</span></span><Link href="/pos/businesses" style={{color:"#43d6c5"}}>Open business directory →</Link></section>
      <div className="section-head"><h2>Businesses and subscriptions</h2></div>
      <section className="grid">
        <Metric label="Registered businesses" value={data.summary.businessCount}/>
        <Metric label="Active businesses" value={data.summary.activeBusinessCount}/>
        <Metric label="Suspended businesses" value={data.summary.suspendedBusinessCount}/>
        <Metric label="Free allowance businesses" value={data.summary.freeAllowanceBusinesses}/>
        <Metric label="Active subscriptions" value={data.summary.activeSubscriptions}/>
        <Metric label="Past-due subscriptions" value={data.summary.pastDueSubscriptions}/>
        <Metric label="Free paid records used" value={data.summary.freePaidRecordsUsed}/>
      </section>
      <div className="section-head"><h2>Recorded sales</h2><span>Payments recorded by merchants, not collected by POS</span></div>
      <section className="grid">
        <Metric label="Paid transactions" value={data.summary.paidTransactionCount}/>
        <Metric label="Sales today" value={`R${Number(data.summary.salesToday).toLocaleString("en-ZA",{minimumFractionDigits:2,maximumFractionDigits:2})`}/>
        <Metric label="Transactions today" value={data.summary.transactionsToday}/>
        <Metric label="Sales this month" value={`R${Number(data.summary.salesThisMonth).toLocaleString("en-ZA",{minimumFractionDigits:2,maximumFractionDigits:2})`}/>
        <Metric label="Transactions this month" value={data.summary.transactionsThisMonth}/>
        <Metric label="All-time recorded sales" value={`R${Number(data.summary.allTimeSales).toLocaleString("en-ZA",{minimumFractionDigits:2,maximumFractionDigits:2})`}/>
        <Metric label="Draft transactions" value={data.summary.draftTransactions}/>
        <Metric label="Voided transactions" value={data.summary.voidTransactions}/>
      </section>
      <div className="section-head"><h2>Products and stock</h2></div>
      <section className="grid">
        <Metric label="Products" value={data.summary.productCount}/>
        <Metric label="Low stock (5 or fewer)" value={data.summary.lowStockProductCount}/>
        <Metric label="Out of stock" value={data.summary.outOfStockProductCount}/>
      </section>
    </>}
  </main>;
}

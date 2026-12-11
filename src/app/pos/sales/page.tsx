import Link from "next/link";
import {requirePortalOwner} from "@/lib/auth/owner";
import {getPosSummary} from "@/lib/dashboard";
const rand=(v:number|string)=>`R${Number(v).toLocaleString("en-ZA",{minimumFractionDigits:2,maximumFractionDigits:2})}`;
export default async function PosSalesPage(){
 await requirePortalOwner();const data=await getPosSummary();
 return <main style={{maxWidth:1280,margin:"32px auto",padding:24,color:"#f5f8fb"}}><Link href="/pos" style={{color:"#43d6c5"}}>← POS overview</Link><header style={{margin:"24px 0"}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA POS</p><h1 style={{fontSize:30,margin:"8px 0"}}>Recorded sales oversight</h1><p style={{color:"#8da4bb"}}>Aggregate merchant-recorded sales only. POS does not collect the merchant&apos;s customer payments.</p></header>
 {!data?<section className="panel"><p className="notice">POS sales analytics are unavailable.</p></section>:<>
 <section className="grid"><article className="panel"><div className="metric-label">Sales today</div><div className="metric-value">{rand(data.summary.salesToday)}</div></article><article className="panel"><div className="metric-label">Sales this month</div><div className="metric-value">{rand(data.summary.salesThisMonth)}</div></article><article className="panel"><div className="metric-label">All-time recorded sales</div><div className="metric-value">{rand(data.summary.allTimeSales)}</div></article><article className="panel"><div className="metric-label">Paid transactions</div><div className="metric-value">{data.summary.paidTransactionCount}</div></article></section>
 <div className="section-head"><h2>Payment-method distribution</h2></div><section className="panel" style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}><thead><tr>{["Payment method","Paid transactions","Recorded sales"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>{data.summary.paymentMethodDistribution.map((row,i)=><tr key={i}><td style={td}>{String(row.paymentMethod)}</td><td style={td}>{String(row.transactionCount)}</td><td style={td}>{rand(String(row.salesTotal))}</td></tr>)}</tbody></table>{data.summary.paymentMethodDistribution.length===0?<p className="notice">No paid transactions recorded.</p>:null}</section>
 <div className="section-head"><h2>Last seven days</h2></div><section className="panel" style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}><thead><tr>{["Date","Paid transactions","Recorded sales"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>{data.summary.salesTrend.map((row,i)=><tr key={i}><td style={td}>{String(row.day)}</td><td style={td}>{String(row.transactionCount)}</td><td style={td}>{rand(String(row.salesTotal))}</td></tr>)}</tbody></table>{data.summary.salesTrend.length===0?<p className="notice">No paid sales in this period.</p>:null}</section>
 </>}
 </main>;
}
const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

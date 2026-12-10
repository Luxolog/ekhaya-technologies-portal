import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { getPartnerSummary } from "@/lib/partner-summary";

export default async function PartnersPage() {
  await requirePortalOwner();
  const data = await getPartnerSummary();
  return <main style={{maxWidth:1280,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
    <header style={{margin:"24px 0"}}>
      <p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA PRICE CHECKER · PARTNER PROGRAMME</p>
      <h1 style={{fontSize:30,margin:"8px 0"}}>Partners & referrals</h1>
      <p style={{color:"#8da4bb"}}>Read-only oversight of partner programmes, referred sellers, commission records and search-credit allocations.</p>
    </header>
    {!data ? <section className="panel"><p className="notice">Partner data is unavailable. The live Price Checker database has partner tables, but this environment has not returned a verified read from those source tables.</p></section> : <>
      <section className="grid">
        <Metric label="Partner programmes" value={data.programCount}/>
        <Metric label="Active programmes" value={data.activeProgramCount}/>
        <Metric label="Referrals recorded" value={data.referralCount}/>
        <Metric label="First paid referrals" value={data.paidReferralCount}/>
        <Metric label="Commission ledger entries" value={data.commissionEntryCount}/>
        <Metric label="Monthly statements" value={data.statementCount}/>
        <Metric label="Paid search-credit allocations" value={data.creditAllocationCount}/>
      </section>
      <section className="panel" style={{marginTop:22,overflowX:"auto"}}>
        <h2 style={{fontSize:18,marginBottom:12}}>Partner programme register</h2>
        {data.programs.length===0?<p className="notice">No partner programmes are recorded.</p>:
        <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}>
          <thead><tr>{["Partner","Referral code","Status","Programme live","Created","Terminated"].map(label=><th key={label} style={th}>{label}</th>)}</tr></thead>
          <tbody>{data.programs.map(program=><tr key={program.id}>
            <td style={td}><strong>{program.partner_name}</strong><div style={{color:"#8da4bb",fontSize:11}}>{program.partner_slug}</div></td>
            <td style={td}><code>{program.referral_code}</code></td>
            <td style={td}><span style={{color:program.status==="active"?"#43d6c5":program.status==="terminated"?"#f29b83":"#e6c477"}}>{program.status}</span></td>
            <td style={td}>{program.program_live_at?new Date(program.program_live_at).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"}):"—"}</td>
            <td style={td}>{new Date(program.created_at).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</td>
            <td style={td}>{program.terminated_at?new Date(program.terminated_at).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"}):"—"}</td>
          </tr>)}</tbody>
        </table>}
      </section>
      <p className="footer-note">Partner account identities and referral records remain in the Price Checker source database. This dashboard does not edit partner status, referral attribution, commissions or credit balances.</p>
    </>}
  </main>;
}

function Metric({label,value}:{label:string;value:number}) {
  return <article className="panel"><div className="metric-label">{label}</div><div className="metric-value">{value}</div></article>;
}
const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

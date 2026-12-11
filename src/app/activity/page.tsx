import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { getGroupActivity } from "@/lib/group-activity";

const sourceNames = {
  hub: "Ekhaya Hub",
  pos: "Ekhaya POS",
  priceChecker: "Price Checker",
  ownerPortal: "Owner Portal",
} as const;

export default async function ActivityPage() {
  await requirePortalOwner();
  const data = await getGroupActivity();
  const sourceRows = [
    { key: "hub", label: sourceNames.hub, connected: data.sources.hub, count: data.sourceCounts.hub },
    { key: "pos", label: sourceNames.pos, connected: data.sources.pos, count: data.sourceCounts.pos },
    { key: "priceChecker", label: sourceNames.priceChecker, connected: data.sources.priceChecker, count: data.sourceCounts.priceChecker },
    { key: "ownerPortal", label: sourceNames.ownerPortal, connected: data.sources.ownerPortal, count: data.sourceCounts.ownerPortal },
  ];

  return <main style={{maxWidth:1440,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
    <header style={{margin:"24px 0"}}>
      <p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA TECHNOLOGIES · GROUP ADMINISTRATION</p>
      <h1 style={{fontSize:30,margin:"8px 0"}}>Group activity centre</h1>
      <p style={{color:"#8da4bb"}}>Recent business, sale, inventory, subscription, marketplace-usage and owner-administration events from their source systems. Last 30 days; latest 100 events.</p>
    </header>

    <section className="grid">
      {sourceRows.map(source=><article className="panel" key={source.key}>
        <div className="platform-heading">
          <div className="metric-label">{source.label}</div>
          <span className={source.connected ? "status status-live" : "status"}>{source.connected ? "Connected" : "Unavailable"}</span>
        </div>
        <div className="metric-value">{source.count ?? "—"}</div>
        <div className="metric-note">{source.connected ? "Events found in the selected period" : "Source credentials or endpoint are not configured"}</div>
      </article>)}
    </section>

    <section className="panel" style={{marginTop:22,overflowX:"auto"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",marginBottom:12}}>
        <h2 style={{fontSize:18}}>Latest group events</h2>
        <span style={{color:"#8da4bb",fontSize:12}}>Generated {new Date(data.generatedAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})} · {data.totalCount} source events</span>
      </div>
      {data.events.length === 0 ? <p className="notice">No recent events are available. Check the source connection status above. The feed does not create placeholder activity.</p> :
      <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}>
        <thead><tr>{["Source","Activity","Category","Target","Outcome","Date and time"].map(label=><th key={label} style={th}>{label}</th>)}</tr></thead>
        <tbody>{data.events.map(event=><tr key={event.id}>
          <td style={td}>{event.source === "ekhaya-hub" ? "Hub" : event.source === "ekhaya-pos" ? "POS" : event.source === "price-checker" ? "Price Checker" : "Owner Portal"}</td>
          <td style={td}><strong>{event.description}</strong><div style={{color:"#8da4bb",fontSize:11}}>{event.event_type}</div></td>
          <td style={td}>{event.category}</td>
          <td style={td}>{event.target_name ?? event.target_type}{event.target_id ? <div style={{color:"#8da4bb",fontSize:11}}>{event.target_id}</div> : null}</td>
          <td style={td}><span style={{color:event.outcome==="success"?"#43d6c5":event.outcome==="failure"?"#f29b83":"#e6c477"}}>{event.outcome}</span></td>
          <td style={td}>{new Date(event.created_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</td>
        </tr>)}</tbody>
      </table>}
    </section>
    <p className="footer-note">Each source remains authoritative for its own records. Customer details, payment credentials, marketplace search terms and raw webhook payloads are not exposed in this feed.</p>
  </main>;
}

const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

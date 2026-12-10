import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { createAdminClient } from "@/lib/supabase/admin";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AuditLogPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePortalOwner("audit_log");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const action = typeof params.action === "string" ? params.action : "";
  const outcome = typeof params.outcome === "string" ? params.outcome : "";
  const from = typeof params.from === "string" ? params.from : "";
  const to = typeof params.to === "string" ? params.to : "";
  const requested = Math.max(1, Number.parseInt(typeof params.page === "string" ? params.page : "1", 10) || 1);
  const pageSize = 50;
  const admin = createAdminClient();

  let query = admin.from("portal_audit_events")
    .select("id,actor_user_id,action,target_type,target_ref,outcome,request_id,metadata,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (q) {
    const escaped = q.replace(/[,%_]/g, value => `\\${value}`);
    query = query.or(`action.ilike.%${escaped}%,target_ref.ilike.%${escaped}%,request_id.ilike.%${escaped}%`);
  }
  if (action) query = query.eq("action", action);
  if (outcome) query = query.eq("outcome", outcome);
  if (from && !Number.isNaN(Date.parse(from))) query = query.gte("created_at", new Date(from).toISOString());
  if (to && !Number.isNaN(Date.parse(to))) query = query.lt("created_at", new Date(new Date(to).getTime() + 86400000).toISOString());

  const result = await query.range((requested - 1) * pageSize, requested * pageSize - 1);
  const events = result.data ?? [];
  const totalCount = result.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(requested, pageCount);
  const actorIds = [...new Set(events.map(event => event.actor_user_id).filter((id): id is string => Boolean(id)))];
  const actorResults = await Promise.all(actorIds.map(id => admin.auth.admin.getUserById(id)));
  const actors = new Map(actorIds.map((id, index) => [id, actorResults[index].data.user?.email ?? id]));

  const pageUrl = (nextPage: number) => {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    if (action) search.set("action", action);
    if (outcome) search.set("outcome", outcome);
    if (from) search.set("from", from);
    if (to) search.set("to", to);
    search.set("page", String(nextPage));
    return `/audit-log?${search.toString()}`;
  };

  return <main style={{maxWidth:1440,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
    <header style={{margin:"24px 0"}}>
      <p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>GOVERNANCE</p>
      <h1 style={{fontSize:30,margin:"8px 0"}}>Audit log</h1>
      <p style={{color:"#8da4bb"}}>Read-only record of Owner Portal access and administrative activity.</p>
    </header>
    {result.error || actorResults.some(item => item.error) ? <section className="panel"><p className="notice">Audit records could not be loaded. Check the server-only portal database integration.</p></section> :
    <>
      <section className="grid">
        <article className="panel"><div className="metric-label">Matching events</div><div className="metric-value">{totalCount}</div></article>
        <article className="panel"><div className="metric-label">Events on this page</div><div className="metric-value">{events.length}</div></article>
      </section>
      <form method="get" style={{display:"flex",gap:10,flexWrap:"wrap",margin:"22px 0"}}>
        <input name="q" defaultValue={q} placeholder="Search action, target or request ID" style={field}/>
        <input name="action" defaultValue={action} placeholder="Exact action" style={field}/>
        <select name="outcome" defaultValue={outcome} style={field}><option value="">All outcomes</option><option value="success">Success</option><option value="denied">Denied</option><option value="failed">Failed</option></select>
        <label style={dateLabel}>From <input type="date" name="from" defaultValue={from} style={dateField}/></label>
        <label style={dateLabel}>To <input type="date" name="to" defaultValue={to} style={dateField}/></label>
        <button type="submit" style={submit}>Apply filters</button>
        <Link href="/audit-log" style={{alignSelf:"center",color:"#8da4bb"}}>Clear</Link>
      </form>
      <section className="panel" style={{overflowX:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}>
          <thead><tr>{["Date and time","Actor","Action","Target","Outcome","Reason / details","Request"].map(label=><th key={label} style={th}>{label}</th>)}</tr></thead>
          <tbody>{events.map(event=><tr key={event.id}>
            <td style={td}>{new Date(event.created_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</td>
            <td style={td}>{event.actor_user_id ? actors.get(event.actor_user_id) : "System"}</td>
            <td style={td}>{event.action}</td>
            <td style={td}>{event.target_type}{event.target_ref ? <div style={{color:"#8da4bb",fontSize:11,overflowWrap:"anywhere"}}>{event.target_ref}</div> : null}</td>
            <td style={td}><span style={{color:event.outcome==="success"?"#43d6c5":event.outcome==="denied"?"#e9c27a":"#f08b8b"}}>{event.outcome}</span></td>
            <td style={{...td,maxWidth:360,whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{event.metadata && Object.keys(event.metadata).length ? JSON.stringify(event.metadata,null,2) : "—"}</td>
            <td style={td}>{event.request_id ?? "—"}</td>
          </tr>)}</tbody>
        </table>
        {events.length===0?<p className="notice">No audit events match these filters.</p>:null}
      </section>
      <div style={{display:"flex",justifyContent:"space-between",marginTop:16,fontSize:13}}>
        <span style={{color:"#8da4bb"}}>Page {currentPage} of {pageCount} · {totalCount} events</span>
        <div style={{display:"flex",gap:14}}>{currentPage>1?<Link href={pageUrl(currentPage-1)} style={{color:"#43d6c5"}}>Previous</Link>:null}{currentPage<pageCount?<Link href={pageUrl(currentPage+1)} style={{color:"#43d6c5"}}>Next</Link>:null}</div>
      </div>
    </>}
  </main>;
}

const field={minWidth:180,padding:"11px 12px",border:"1px solid #294257",borderRadius:9,background:"#0b1b2a",color:"#f5f8fb"};
const dateLabel={display:"flex",alignItems:"center",gap:8,color:"#8da4bb",fontSize:12};
const dateField={padding:"10px",border:"1px solid #294257",borderRadius:9,background:"#0b1b2a",color:"#f5f8fb"};
const submit={padding:"11px 15px",border:0,borderRadius:9,background:"#43d6c5",color:"#07131f",fontWeight:700,cursor:"pointer"};
const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

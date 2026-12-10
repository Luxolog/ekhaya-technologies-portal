import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { getHubMerchants } from "@/lib/dashboard";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function HubMerchantsPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePortalOwner("hub_merchants");
  const params = await searchParams;
  const data = await getHubMerchants();
  const qValue = typeof params.q === "string" ? params.q : "";
  const status = typeof params.status === "string" ? params.status : "";
  const plan = typeof params.plan === "string" ? params.plan : "";
  const pageValue = typeof params.page === "string" ? params.page : "1";
  const q = qValue.trim().toLowerCase();
  const page = Math.max(1, Number.parseInt(pageValue, 10) || 1);
  const filtered = (data?.merchants ?? []).filter(merchant => {
    const matchesQuery = !q || [merchant.name, merchant.email ?? "", ...merchant.stores.map(store => store.name)]
      .some(value => value.toLowerCase().includes(q));
    const matchesStatus = !status || merchant.accountStatus === status;
    const matchesPlan = !plan || merchant.plan === plan;
    return matchesQuery && matchesStatus && matchesPlan;
  });
  const pageSize = 25;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const query = (nextPage: number) => {
    const search = new URLSearchParams();
    if (params.q) search.set("q", params.q);
    if (params.status) search.set("status", params.status);
    if (params.plan) search.set("plan", params.plan);
    search.set("page", String(nextPage));
    return `/hub-merchants?${search.toString()}`;
  };

  return <main style={{maxWidth:1440,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
    <header style={{margin:"24px 0"}}>
      <p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA HUB</p>
      <h1 style={{fontSize:30,margin:"8px 0"}}>Hub merchants</h1>
      <p style={{color:"#8da4bb"}}>Merchant and store oversight from Hub&apos;s source-of-truth database. This view is read-only.</p>
    </header>
    {!data ? <section className="panel"><p className="notice">Hub merchant records are unavailable. Check the signed Hub integration and its server-only credentials.</p></section> :
    <>
      <section className="grid">
        <article className="panel"><div className="metric-label">Total merchants</div><div className="metric-value">{data.totalCount}</div></article>
        <article className="panel"><div className="metric-label">Filtered results</div><div className="metric-value">{filtered.length}</div></article>
        <article className="panel"><div className="metric-label">Published stores</div><div className="metric-value">{data.merchants.reduce((sum,m)=>sum+m.stores.filter(s=>s.status==="published").length,0)}</div></article>
        <article className="panel"><div className="metric-label">Last updated</div><div className="metric-note">{new Date(data.generatedAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</div></article>
      </section>
      <form method="get" style={{display:"flex",gap:10,flexWrap:"wrap",margin:"22px 0"}}>
        <input name="q" defaultValue={qValue} placeholder="Search merchant, email or store" style={field}/>
        <select name="status" defaultValue={status} style={field}><option value="">All account statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select>
        <select name="plan" defaultValue={plan} style={field}><option value="">All plans</option>{["free","growth","business","scale"].map(value=><option key={value} value={value}>{value}</option>)}</select>
        <button type="submit" style={submit}>Apply filters</button>
        <Link href="/hub-merchants" style={{alignSelf:"center",color:"#8da4bb"}}>Clear</Link>
      </form>
      {data.truncated ? <p style={{color:"#e9c27a",fontSize:13}}>The source returned its latest 1,000 merchant records. Additional server pagination is still required for larger accounts.</p> : null}
      <section className="panel" style={{overflowX:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}>
          <thead><tr>{["Merchant","Email verification","Plan / subscription","Stores","Products","Account","Last activity"].map(label=><th key={label} style={th}>{label}</th>)}</tr></thead>
          <tbody>{visible.map(merchant=><tr key={merchant.id}>
            <td style={td}><Link href={`/hub-merchants/${merchant.id}`} style={{color:"#43d6c5",fontWeight:650}}>{merchant.name}</Link><div style={{color:"#8da4bb",fontSize:12}}>{merchant.email ?? "No email returned"}</div><div style={{color:"#71879b",fontSize:11}}>Joined {new Date(merchant.registeredAt).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</div></td>
            <td style={td}><span style={{color:merchant.emailVerified?"#43d6c5":"#e9c27a"}}>{merchant.emailVerified?"Verified":"Unverified"}</span></td>
            <td style={td}>{merchant.plan}<div style={{color:"#8da4bb",fontSize:12}}>{merchant.subscriptionStatus}</div></td>
            <td style={td}>{merchant.stores.length}<div style={{color:"#8da4bb",fontSize:12}}>{merchant.stores.filter(s=>s.status==="published").length} published</div></td>
            <td style={td}>{merchant.stores.reduce((sum,s)=>sum+s.productCount,0)}</td>
            <td style={td}><span style={{color:merchant.accountStatus==="active"?"#43d6c5":"#e9c27a"}}>{merchant.accountStatus}</span></td>
            <td style={td}>{merchant.lastActivityAt?new Date(merchant.lastActivityAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"}):"Never"}</td>
          </tr>)}</tbody>
        </table>
        {visible.length===0 ? <p className="notice">No merchants match these filters.</p> : null}
      </section>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:16,color:"#8da4bb",fontSize:13}}>
        <span>Page {currentPage} of {pageCount}</span>
        <div style={{display:"flex",gap:14}}>{currentPage>1?<Link href={query(currentPage-1)} style={{color:"#43d6c5"}}>Previous</Link>:null}{currentPage<pageCount?<Link href={query(currentPage+1)} style={{color:"#43d6c5"}}>Next</Link>:null}</div>
      </div>
    </>}
  </main>;
}

const field={minWidth:180,padding:"11px 12px",border:"1px solid #294257",borderRadius:9,background:"#0b1b2a",color:"#f5f8fb"};
const submit={padding:"11px 15px",border:0,borderRadius:9,background:"#43d6c5",color:"#07131f",fontWeight:700,cursor:"pointer"};
const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

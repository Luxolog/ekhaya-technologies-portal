import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { createAdminClient } from "@/lib/supabase/admin";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SellersPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePortalOwner("price_checker_sellers");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const status = typeof params.status === "string" ? params.status : "";
  const plan = typeof params.plan === "string" ? params.plan : "";
  const requestedPage = typeof params.page === "string" ? params.page : "1";
  const pageSize = 25;
  const requested = Math.max(1, Number.parseInt(requestedPage, 10) || 1);
  const admin = createAdminClient();

  let query = admin.from("profiles")
    .select("id,display_name,account_id,seller_code,plan_code,account_status,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (q) {
    const escaped = q.replace(/[,%_]/g, value => `\\${value}`);
    query = query.or(`display_name.ilike.%${escaped}%,account_id.ilike.%${escaped}%,seller_code.ilike.%${escaped}%`);
  }
  if (status) query = query.eq("account_status", status);
  if (plan) query = query.eq("plan_code", plan);

  const start = (requested - 1) * pageSize;
  const [profilesResult] = await Promise.all([query.range(start, start + pageSize - 1)]);
  const profiles = profilesResult.data ?? [];
  const users = await Promise.all(profiles.map(profile => admin.auth.admin.getUserById(profile.id)));
  const emails = new Map(profiles.map((profile, index) => [profile.id, users[index].data.user?.email ?? ""]));
  const totalCount = profilesResult.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(requested, pageCount);
  const pageUrl = (nextPage: number) => {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    if (status) search.set("status", status);
    if (plan) search.set("plan", plan);
    search.set("page", String(nextPage));
    return `/sellers?${search.toString()}`;
  };

  return <main style={{maxWidth:1180,margin:"40px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
    <header style={{margin:"24px 0"}}>
      <p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>PRICE CHECKER</p>
      <h1 style={{fontSize:30,margin:"8px 0"}}>Seller accounts</h1>
      <p style={{color:"#8da4bb"}}>Price Checker sellers only. Hub merchants and Partners are managed separately.</p>
    </header>
    {profilesResult.error || users.some(result => result.error) ? <section className="panel"><p className="notice">Seller records could not be loaded completely. Check the server-side Supabase integration.</p></section> :
    <>
      <form method="get" style={{display:"flex",gap:10,flexWrap:"wrap",margin:"22px 0"}}>
        <input name="q" defaultValue={q} placeholder="Search seller name or account code" style={field}/>
        <select name="status" defaultValue={status} style={field}><option value="">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select>
        <input name="plan" defaultValue={plan} placeholder="Plan code" style={field}/>
        <button type="submit" style={submit}>Apply filters</button>
        <Link href="/sellers" style={{alignSelf:"center",color:"#8da4bb"}}>Clear</Link>
      </form>
      <section className="panel" style={{overflowX:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",gap:16,marginBottom:16}}>
          <strong>{totalCount} seller accounts</strong><span style={{color:"#8da4bb",fontSize:12}}>Page {currentPage} of {pageCount} · read-only</span>
        </div>
        <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}>
          <thead><tr>{["Account","Seller","Email","Plan","Status","Joined"].map(label=><th key={label} style={th}>{label}</th>)}</tr></thead>
          <tbody>{profiles.map(profile=><tr key={profile.id}>
            <td style={td}>{profile.account_id ?? profile.seller_code ?? "—"}</td>
            <td style={td}>{profile.display_name ?? "Unnamed seller"}</td>
            <td style={td}>{emails.get(profile.id) || "—"}</td>
            <td style={td}>{profile.plan_code}</td>
            <td style={td}><span style={{color:profile.account_status==="active"?"#43d6c5":"#e9c27a"}}>{profile.account_status}</span></td>
            <td style={td}>{new Date(profile.created_at).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</td>
          </tr>)}</tbody>
        </table>
        {profiles.length===0?<p className="notice">No sellers match these filters.</p>:null}
      </section>
      <div style={{display:"flex",justifyContent:"space-between",marginTop:16,fontSize:13}}>
        <span style={{color:"#8da4bb"}}>Showing {profiles.length} of {totalCount}</span>
        <div style={{display:"flex",gap:14}}>{currentPage>1?<Link href={pageUrl(currentPage-1)} style={{color:"#43d6c5"}}>Previous</Link>:null}{currentPage<pageCount?<Link href={pageUrl(currentPage+1)} style={{color:"#43d6c5"}}>Next</Link>:null}</div>
      </div>
    </>}
  </main>;
}

const field={minWidth:180,padding:"11px 12px",border:"1px solid #294257",borderRadius:9,background:"#0b1b2a",color:"#f5f8fb"};
const submit={padding:"11px 15px",border:0,borderRadius:9,background:"#43d6c5",color:"#07131f",fontWeight:700,cursor:"pointer"};
const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

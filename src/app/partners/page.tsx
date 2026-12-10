import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { createAdminClient } from "@/lib/supabase/admin";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function PartnersPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePortalOwner("partners");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const status = typeof params.status === "string" ? params.status : "";
  const requestedPage = typeof params.page === "string" ? params.page : "1";
  const pageSize = 25;
  const requested = Math.max(1, Number.parseInt(requestedPage, 10) || 1);
  const admin = createAdminClient();

  let query = admin.from("partner_programs")
    .select("id,partner_name,partner_slug,referral_code,status,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (q) {
    const escaped = q.replace(/[,%_]/g, value => `\\${value}`);
    query = query.or(`partner_name.ilike.%${escaped}%,partner_slug.ilike.%${escaped}%,referral_code.ilike.%${escaped}%`);
  }
  if (status) query = query.eq("status", status);

  const start = (requested - 1) * pageSize;
  const partnersResult = await query.range(start, start + pageSize - 1);
  const partners = partnersResult.data ?? [];
  const referralResults = await Promise.all(partners.map(partner =>
    admin.from("partner_referrals").select("id", { count: "exact", head: true }).eq("partner_id", partner.id)
  ));
  const referralCounts = new Map(partners.map((partner, index) => [partner.id, referralResults[index].count ?? 0]));
  const totalCount = partnersResult.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(requested, pageCount);
  const pageUrl = (nextPage: number) => {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    if (status) search.set("status", status);
    search.set("page", String(nextPage));
    return `/partners?${search.toString()}`;
  };

  return <main style={{maxWidth:1180,margin:"40px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
    <header style={{margin:"24px 0"}}>
      <p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA TECHNOLOGIES</p>
      <h1 style={{fontSize:30,margin:"8px 0"}}>Partner management</h1>
      <p style={{color:"#8da4bb"}}>Partner programmes and referrals remain separate from Price Checker sellers and Ekhaya Hub merchants.</p>
    </header>
    {partnersResult.error || referralResults.some(result => result.error) ? <section className="panel"><p className="notice">Partner records could not be loaded completely. Check the server-side Supabase integration.</p></section> :
    <>
      <form method="get" style={{display:"flex",gap:10,flexWrap:"wrap",margin:"22px 0"}}>
        <input name="q" defaultValue={q} placeholder="Search partner name, slug or referral code" style={field}/>
        <select name="status" defaultValue={status} style={field}><option value="">All statuses</option><option value="active">Active</option><option value="pending">Pending</option><option value="suspended">Suspended</option></select>
        <button type="submit" style={submit}>Apply filters</button>
        <Link href="/partners" style={{alignSelf:"center",color:"#8da4bb"}}>Clear</Link>
      </form>
      <section className="panel" style={{overflowX:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",gap:16,marginBottom:16}}>
          <strong>{totalCount} partner programmes</strong><span style={{color:"#8da4bb",fontSize:12}}>Page {currentPage} of {pageCount} · read-only</span>
        </div>
        <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}>
          <thead><tr>{["Partner","Referral code","Status","Referrals","Created"].map(label=><th key={label} style={th}>{label}</th>)}</tr></thead>
          <tbody>{partners.map(partner=><tr key={partner.id}>
            <td style={td}><strong>{partner.partner_name}</strong><div style={{color:"#8da4bb",fontSize:12}}>{partner.partner_slug}</div></td>
            <td style={td}>{partner.referral_code}</td>
            <td style={td}><span style={{color:partner.status==="active"?"#43d6c5":"#e9c27a"}}>{partner.status}</span></td>
            <td style={td}>{referralCounts.get(partner.id) ?? 0}</td>
            <td style={td}>{new Date(partner.created_at).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</td>
          </tr>)}</tbody>
        </table>
        {partners.length===0?<p className="notice">No partners match these filters.</p>:null}
      </section>
      <div style={{display:"flex",justifyContent:"space-between",marginTop:16,fontSize:13}}>
        <span style={{color:"#8da4bb"}}>Showing {partners.length} of {totalCount}</span>
        <div style={{display:"flex",gap:14}}>{currentPage>1?<Link href={pageUrl(currentPage-1)} style={{color:"#43d6c5"}}>Previous</Link>:null}{currentPage<pageCount?<Link href={pageUrl(currentPage+1)} style={{color:"#43d6c5"}}>Next</Link>:null}</div>
      </div>
    </>}
  </main>;
}

const field={minWidth:180,padding:"11px 12px",border:"1px solid #294257",borderRadius:9,background:"#0b1b2a",color:"#f5f8fb"};
const submit={padding:"11px 15px",border:0,borderRadius:9,background:"#43d6c5",color:"#07131f",fontWeight:700,cursor:"pointer"};
const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

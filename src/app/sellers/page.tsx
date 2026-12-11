import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { createAdminClient } from "@/lib/supabase/admin";

type SearchParams=Promise<{page?:string;q?:string;status?:string;plan?:string}>;

export default async function SellersPage({searchParams}:{searchParams:SearchParams}) {
  await requirePortalOwner();
  const params=await searchParams;
  const page=Math.max(1,Number.parseInt(params.page??"1",10)||1);
  const pageSize=25;
  const admin=createAdminClient();
  let query=admin.from("profiles").select("id,display_name,plan_code,account_status,created_at",{count:"exact"}).order("created_at",{ascending:false});
  if(params.q)query=query.ilike("display_name",`%${params.q.replace(/[%_,]/g," ")}%`);
  if(params.status)query=query.eq("account_status",params.status);
  if(params.plan)query=query.eq("plan_code",params.plan);
  const result=await query.range((page-1)*pageSize,page*pageSize-1);
  const profiles=result.data??[];
  const users=await Promise.all(profiles.map(profile=>admin.auth.admin.getUserById(profile.id)));
  const emails=new Map(profiles.map((profile,index)=>[profile.id,users[index].data.user?.email??""]));
  const pageCount=Math.max(1,Math.ceil((result.count??0)/pageSize));
  const pageUrl=(next:number)=>{const s=new URLSearchParams();if(params.q)s.set("q",params.q);if(params.status)s.set("status",params.status);if(params.plan)s.set("plan",params.plan);s.set("page",String(next));return `/sellers?${s.toString()}`;};
  return <main style={{maxWidth:1180,margin:"40px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
    <header style={{margin:"24px 0"}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>PRICE CHECKER</p><h1 style={{fontSize:30,margin:"8px 0"}}>Seller accounts</h1><p style={{color:"#8da4bb"}}>Price Checker seller accounts only. Seller identifiers are the source account UUIDs; no unsupported seller-code fields are assumed.</p></header>
    {result.error?<section className="panel"><p className="notice">Seller records could not be loaded. Check the server-side Supabase integration.</p></section>:<>
      <form method="get" style={{display:"flex",gap:10,flexWrap:"wrap",margin:"18px 0"}}>
        <input name="q" defaultValue={params.q??""} placeholder="Search seller name" style={field}/>
        <select name="status" defaultValue={params.status??""} style={field}><option value="">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select>
        <select name="plan" defaultValue={params.plan??""} style={field}><option value="">All plans</option>{["free","starter","pro","business"].map(x=><option key={x} value={x}>{x}</option>)}</select>
        <button type="submit" style={submit}>Apply filters</button><Link href="/sellers" style={{alignSelf:"center",color:"#8da4bb"}}>Clear</Link>
      </form>
      <section className="panel" style={{overflowX:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",gap:16,marginBottom:16}}><strong>{result.count??0} seller accounts</strong><span style={{color:"#8da4bb",fontSize:12}}>Page {page} of {pageCount} · 25 per page</span></div>
        <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}>
          <thead><tr>{["Account ID","Seller","Email","Plan","Status","Joined"].map(label=><th key={label} style={th}>{label}</th>)}</tr></thead>
          <tbody>{profiles.map(profile=><tr key={profile.id}>
            <td style={td}>{profile.id}</td><td style={td}>{profile.display_name??"Unnamed seller"}</td><td style={td}>{emails.get(profile.id)||"—"}</td><td style={td}>{profile.plan_code}</td>
            <td style={td}><span style={{color:profile.account_status==="active"?"#43d6c5":"#e9c27a"}}>{profile.account_status}</span></td>
            <td style={td}>{new Date(profile.created_at).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</td>
          </tr>)}</tbody>
        </table>
        {profiles.length===0?<p className="notice">No sellers match these filters.</p>:null}
        <div style={{display:"flex",justifyContent:"space-between",marginTop:16}}>{page>1?<Link href={pageUrl(page-1)} style={{color:"#43d6c5"}}>Previous</Link>:<span/>}{page<pageCount?<Link href={pageUrl(page+1)} style={{color:"#43d6c5"}}>Next</Link>:null}</div>
      </section>
    </>}
  </main>;
}
const field={minWidth:180,padding:"11px 12px",border:"1px solid #294257",borderRadius:9,background:"#0b1b2a",color:"#f5f8fb"};
const submit={padding:"11px 15px",border:0,borderRadius:9,background:"#43d6c5",color:"#07131f",fontWeight:700,cursor:"pointer"};
const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

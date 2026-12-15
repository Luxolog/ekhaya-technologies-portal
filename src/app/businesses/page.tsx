import Link from "next/link";
import BusinessCreateForm from "./business-create-form";
import { requirePortalOwner } from "@/lib/auth/owner";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function BusinessesPage() {
  await requirePortalOwner("businesses.registry");
  const db = createAdminClient();
  const [businesses, templates, modules] = await Promise.all([
    db.schema("owner_portal").from("businesses").select("id,business_name,industry,status,created_at").order("created_at",{ascending:false}).limit(50),
    db.schema("owner_portal").from("industry_templates").select("template_key,name,industry,default_modules").eq("status","active").order("name"),
    db.schema("owner_portal").from("module_catalog").select("module_key,name,category,owning_product_key").neq("status","deprecated").order("name"),
  ]);
  const unavailable = Boolean(businesses.error || templates.error || modules.error);
  const businessRows = businesses.data ?? [];
  const templateRows = templates.data ?? [];
  const moduleRows = modules.data ?? [];
  return <main style={{maxWidth:1440,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
    <header style={{margin:"24px 0"}}><p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>CENTRAL BUSINESS CONTROL PLANE</p><h1 style={{fontSize:30,margin:"8px 0"}}>Ekhaya Businesses</h1><p style={{color:"#8da4bb"}}>Register businesses, apply reusable industry templates and manage workspace modules without replacing each product&apos;s operational database.</p></header>
    {unavailable ? <section className="panel"><p className="notice">The business registry could not be loaded. Check the owner portal database connection and registry permissions, then try again.</p></section> : <>
      <section className="grid">
        <article className="panel"><div className="metric-label">Registered businesses</div><div className="metric-value">{businessRows.length}</div></article>
        <article className="panel"><div className="metric-label">Industry templates</div><div className="metric-value">{templateRows.length}</div></article>
        <article className="panel"><div className="metric-label">Available modules</div><div className="metric-value">{moduleRows.length}</div></article>
      </section>
      <BusinessCreateForm templates={templateRows} />
      <section className="panel" style={{marginTop:20,padding:20}}>
        <h2 style={{fontSize:20}}>Registry model</h2>
        <p style={{color:"#8da4bb"}}>A business receives one central workspace. Templates suggest its initial modules; module activation and product mappings remain explicit. Hub, POS and other products continue to own their own transactions and operational records.</p>
        <h3 style={{marginTop:18}}>Industry templates</h3>
        <div className="grid">{templateRows.map((item)=><article className="panel" key={item.template_key}><h3>{item.name}</h3><p style={{color:"#8da4bb"}}>{item.industry}</p><p style={{fontSize:12,color:"#43d6c5"}}>{item.default_modules.join(" · ")}</p></article>)}</div>
      </section>
      <section className="panel" style={{marginTop:20,padding:20,overflowX:"auto"}}>
        <h2 style={{fontSize:20}}>Registered businesses</h2>
        <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}><thead><tr>{["Business","Industry","Status","Created"].map(x=><th key={x} style={th}>{x}</th>)}</tr></thead><tbody>
          {businessRows.map((b)=><tr key={b.id}><td style={td}><Link href={`/businesses/${b.id}`} style={{color:"#43d6c5",fontWeight:600}}>{b.business_name}</Link></td><td style={td}>{b.industry}</td><td style={td}>{b.status}</td><td style={td}>{new Date(b.created_at).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</td></tr>)}
        </tbody></table>
        {businessRows.length===0?<p className="notice">No businesses have been registered yet.</p>:null}
      </section>
      <section className="panel" style={{marginTop:20,padding:20}}><h2 style={{fontSize:20}}>Module catalogue</h2><div className="grid">{moduleRows.map((m)=><article className="panel" key={m.module_key}><h3>{m.name}</h3><p style={{color:"#8da4bb"}}>{m.category} · {m.owning_product_key??"Unassigned"}</p></article>)}</div></section>
    </>}
  </main>;
}
const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043"};

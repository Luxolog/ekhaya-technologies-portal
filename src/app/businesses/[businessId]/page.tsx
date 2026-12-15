import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePortalOwner } from "@/lib/auth/owner";
import { createAdminClient } from "@/lib/supabase/admin";
import WorkspaceManagement from "./workspace-management";

export const dynamic = "force-dynamic";

export default async function BusinessWorkspacePage({ params }: { params: Promise<{ businessId: string }> }) {
  await requirePortalOwner("businesses.workspace.read");
  const { businessId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(businessId)) notFound();

  const db = createAdminClient();
  const { data: business, error: businessError } = await db.schema("owner_portal")
    .from("businesses")
    .select("id,business_name,legal_name,industry,status,country_code,created_at,template_id")
    .eq("id", businessId)
    .maybeSingle();
  if (businessError) throw new Error("Business workspace could not be loaded.");
  if (!business) notFound();

  const { data: workspaces, error: workspaceError } = await db.schema("owner_portal")
    .from("business_workspaces")
    .select("id,workspace_key,display_name,status,created_at")
    .eq("business_id", businessId)
    .order("created_at", { ascending: false })
    .limit(1);
  if (workspaceError) throw new Error("Workspace details could not be loaded.");
  const workspace = workspaces?.[0] ?? null;

  const [modulesResult, membersResult, mappingsResult] = workspace ? await Promise.all([
    db.schema("owner_portal").from("workspace_modules")
      .select("enabled,configuration,activated_at,module:module_catalog(module_key,name,description,category,owning_product_key,status)")
      .eq("workspace_id", workspace.id).order("activated_at"),
    db.schema("owner_portal").from("workspace_members")
      .select("id,email,role,status,created_at,user_id")
      .eq("workspace_id", workspace.id).order("created_at"),
    db.schema("owner_portal").from("application_mappings")
      .select("id,product_key,external_tenant_ref,external_workspace_ref,status,created_at")
      .eq("workspace_id", workspace.id).order("product_key"),
  ]) : [null, null, null];

  if (modulesResult?.error || membersResult?.error || mappingsResult?.error) {
    throw new Error("Workspace configuration could not be loaded.");
  }
  const modules = modulesResult?.data ?? [];
  const members = membersResult?.data ?? [];
  const mappings = mappingsResult?.data ?? [];
  const managementModules = modules.map((item) => {
    const moduleInfo = Array.isArray(item.module) ? item.module[0] : item.module;
    return { moduleKey: moduleInfo?.module_key ?? "", name: moduleInfo?.name ?? "Unknown module", enabled: item.enabled };
  }).filter((item) => item.moduleKey.length > 0);

  return <main style={{maxWidth:1280,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/businesses" style={{color:"#43d6c5"}}>← Ekhaya Businesses</Link>
    <header style={{margin:"24px 0"}}>
      <p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>CENTRAL BUSINESS WORKSPACE</p>
      <h1 style={{fontSize:30,margin:"8px 0"}}>{business.business_name}</h1>
      <p style={{color:"#8da4bb"}}>{business.industry} · {business.country_code} · Business status: {business.status}</p>
    </header>
    <section className="grid">
      <article className="panel"><div className="metric-label">Workspace</div><div className="metric-value" style={{fontSize:18}}>{workspace?.display_name ?? "Not provisioned"}</div><p className="metric-note">{workspace?.workspace_key ?? "No workspace key"}</p></article>
      <article className="panel"><div className="metric-label">Workspace status</div><div className="metric-value" style={{fontSize:22}}>{workspace?.status ?? "Missing"}</div></article>
      <article className="panel"><div className="metric-label">Enabled modules</div><div className="metric-value">{modules.filter((item)=>item.enabled).length}</div></article>
      <article className="panel"><div className="metric-label">Workspace members</div><div className="metric-value">{members.length}</div></article>
    </section>
    {!workspace ? <section className="panel" style={{marginTop:20,padding:20}}><p className="notice">This business does not yet have a workspace. Review provisioning before connecting products.</p></section> : <>
      <section className="panel" style={{marginTop:20,padding:20}}>
        <h2 style={{fontSize:20}}>Workspace modules</h2>
        <p style={{color:"#8da4bb"}}>These modules were assigned by the selected industry template. This view is read-only; module changes will be added through a separately secured workspace action.</p>
        {modules.length===0?<p className="notice">No modules are assigned.</p>:<div className="grid">{modules.map((item,index)=>{
          const moduleInfo = Array.isArray(item.module) ? item.module[0] : item.module;
          return <article className="panel" key={index}>
            <h3>{moduleInfo?.name ?? "Unknown module"}</h3>
            <p style={{color:"#8da4bb"}}>{moduleInfo?.description ?? "Module description unavailable"}</p>
            <p style={{fontSize:12,color:"#43d6c5"}}>{moduleInfo?.owning_product_key ?? "Unassigned product"} · {moduleInfo?.category ?? "Uncategorised"}</p>
            <strong>{item.enabled ? "Enabled" : "Disabled"}</strong>
          </article>;
        })}</div>}
      </section>
      <WorkspaceManagement workspaceId={workspace.id} modules={managementModules} />
      <section className="panel" style={{marginTop:20,padding:20}}>
        <h2 style={{fontSize:20}}>Workspace members</h2>
        {members.length===0?<p className="notice">No members found.</p>:<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}><thead><tr>{["Member","Role","Status","Added"].map(label=><th key={label} style={cellHead}>{label}</th>)}</tr></thead><tbody>{members.map(member=><tr key={member.id}><td style={cell}>{member.email ?? (member.user_id ? "Registered user" : "No email")}</td><td style={cell}>{member.role}</td><td style={cell}>{member.status}</td><td style={cell}>{new Date(member.created_at).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</td></tr>)}</tbody></table></div>}
      </section>
      <section className="panel" style={{marginTop:20,padding:20}}>
        <h2 style={{fontSize:20}}>Product connections</h2>
        <p style={{color:"#8da4bb"}}>Each connected product remains the source of truth for its own operational records. External identifiers are displayed only when a mapping exists.</p>
        {mappings.length===0?<p className="notice">No product connections have been registered for this workspace.</p>:<div className="grid">{mappings.map(mapping=><article className="panel" key={mapping.id}><h3>{mapping.product_key}</h3><p style={{color:"#8da4bb"}}>Connection status: {mapping.status}</p><p style={{fontSize:12}}>Tenant: {mapping.external_tenant_ref ?? "Not linked"}</p><p style={{fontSize:12}}>Workspace: {mapping.external_workspace_ref ?? "Not linked"}</p></article>)}</div>}
      </section>
    </>}
  </main>;
}
const cellHead={padding:12,borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600};
const cell={padding:12,borderBottom:"1px solid #1b3043"};

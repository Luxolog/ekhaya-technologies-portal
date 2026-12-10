import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { createAdminClient } from "@/lib/supabase/admin";

const productNames: Record<string, string> = {
  ekhaya_hub: "Ekhaya Hub",
  price_checker: "Ekhaya Price Checker",
  ekhaya_pos: "Ekhaya POS",
};

export default async function AccountsPage() {
  await requirePortalOwner();
  const admin = createAdminClient();
  const [linksResult, integrationsResult] = await Promise.all([
    admin.schema("owner_portal").from("portal_account_links")
      .select("id,portal_user_id,product_key,external_subject_ref,proof_verified_at,linked_at")
      .eq("status", "active")
      .not("proof_verified_at", "is", null)
      .order("linked_at", { ascending: false })
      .limit(100),
    admin.schema("owner_portal").from("portal_integrations")
      .select("product_key,display_name,status,last_success_at")
      .order("display_name"),
  ]);
  const links = linksResult.error ? [] : linksResult.data ?? [];
  const integrations = integrationsResult.error ? [] : integrationsResult.data ?? [];
  const integrationByProduct = new Map(integrations.map(item => [item.product_key, item]));

  return <main style={{maxWidth:1280,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
    <header style={{margin:"24px 0"}}>
      <p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA TECHNOLOGIES · GROUP ADMINISTRATION</p>
      <h1 style={{fontSize:30,margin:"8px 0"}}>Customer & account directory</h1>
      <p style={{color:"#8da4bb"}}>Verified cross-product account relationships. Product identities remain in their own source systems.</p>
    </header>

    <section className="grid">
      {Object.entries(productNames).map(([key,name]) => {
        const integration = integrationByProduct.get(key);
        const count = links.filter(link => link.product_key === key).length;
        return <article className="panel" key={key}>
          <div className="metric-label">{name}</div>
          <div className="metric-value">{count}</div>
          <div className="metric-note">{integration?.status === "connected" ? "Integration marked connected" : "Integration not yet verified"}</div>
        </article>;
      })}
    </section>

    <section className="panel" style={{marginTop:22,overflowX:"auto"}}>
      <h2 style={{fontSize:18,marginBottom:8}}>Verified linked accounts</h2>
      <p className="notice">Only links with active status and a recorded proof-verification timestamp appear here. Matching email addresses or display names are never treated as proof of account ownership.</p>
      {linksResult.error || integrationsResult.error ? <p className="notice">The account-link registry could not be read. Check the owner_portal schema migration and server-side service-role connection.</p> :
      links.length === 0 ? <p className="notice">No verified cross-product account links exist yet. The directory is ready, but product-side proof-of-control flows must be connected before accounts can be linked.</p> :
      <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}>
        <thead><tr>{["Product","Portal account reference","Verified product account reference","Verified at","Linked at"].map(label=><th key={label} style={th}>{label}</th>)}</tr></thead>
        <tbody>{links.map(link=><tr key={link.id}>
          <td style={td}>{productNames[link.product_key] ?? link.product_key}</td>
          <td style={td}><code>{link.portal_user_id}</code></td>
          <td style={td}><code>{link.external_subject_ref}</code></td>
          <td style={td}>{link.proof_verified_at ? new Date(link.proof_verified_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"}) : "—"}</td>
          <td style={td}>{link.linked_at ? new Date(link.linked_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"}) : "—"}</td>
        </tr>)}</tbody>
      </table>}
    </section>
    <p className="footer-note">Account linking is deliberately read-only in this milestone. No account is linked, merged or modified by this directory.</p>
  </main>;
}

const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

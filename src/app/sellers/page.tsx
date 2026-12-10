import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function SellersPage() {
  await requirePortalOwner("price_checker_sellers");
  const admin = createAdminClient();
  const [profilesResult, usersResult] = await Promise.all([
    admin.from("profiles")
      .select("id,display_name,account_id,seller_code,plan_code,account_status,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);

  const profiles = profilesResult.data ?? [];
  const users = usersResult.data?.users ?? [];
  const emails = new Map(users.map(user => [user.id, user.email ?? ""]));

  return <main style={{maxWidth:1180,margin:"40px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
    <header style={{margin:"24px 0"}}>
      <p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>PRICE CHECKER</p>
      <h1 style={{fontSize:30,margin:"8px 0"}}>Seller accounts</h1>
      <p style={{color:"#8da4bb"}}>Price Checker sellers only. Hub merchants and Partners are managed separately.</p>
    </header>
    {profilesResult.error || usersResult.error ? <section className="panel"><p className="notice">Seller records could not be loaded. Check the server-side Supabase integration.</p></section> :
    <section className="panel" style={{overflowX:"auto"}}>
      <div style={{display:"flex",justifyContent:"space-between",gap:16,marginBottom:16}}>
        <strong>{profiles.length} seller accounts</strong><span style={{color:"#8da4bb",fontSize:12}}>Latest 100 · read-only view</span>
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
    </section>}
  </main>;
}

const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

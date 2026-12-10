import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function PartnersPage() {
  await requirePortalOwner("partners");
  const admin = createAdminClient();
  const [partnersResult, referralsResult] = await Promise.all([
    admin.from("partner_programs")
      .select("id,partner_name,partner_slug,referral_code,status,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    admin.from("partner_referrals").select("partner_id"),
  ]);

  const partners = partnersResult.data ?? [];
  const referralCounts = new Map<string, number>();
  for (const referral of referralsResult.data ?? []) {
    referralCounts.set(referral.partner_id, (referralCounts.get(referral.partner_id) ?? 0) + 1);
  }

  return <main style={{maxWidth:1180,margin:"40px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
    <header style={{margin:"24px 0"}}>
      <p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA TECHNOLOGIES</p>
      <h1 style={{fontSize:30,margin:"8px 0"}}>Partner management</h1>
      <p style={{color:"#8da4bb"}}>Partner programmes and referrals remain separate from Price Checker sellers and Ekhaya Hub merchants.</p>
    </header>
    {partnersResult.error || referralsResult.error ? <section className="panel"><p className="notice">Partner records could not be loaded. Check the server-side Supabase integration.</p></section> :
    <section className="panel" style={{overflowX:"auto"}}>
      <div style={{display:"flex",justifyContent:"space-between",gap:16,marginBottom:16}}>
        <strong>{partners.length} partner programmes</strong><span style={{color:"#8da4bb",fontSize:12}}>Latest 100 · read-only view</span>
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
    </section>}
  </main>;
}

const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

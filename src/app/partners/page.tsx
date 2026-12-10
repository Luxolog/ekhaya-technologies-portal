import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";

export default async function PartnersPage() {
  await requirePortalOwner();
  return <main style={{maxWidth:1180,margin:"40px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link>
    <header style={{margin:"24px 0"}}>
      <p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>EKHAYA TECHNOLOGIES</p>
      <h1 style={{fontSize:30,margin:"8px 0"}}>Partner management</h1>
      <p style={{color:"#8da4bb"}}>Partner programmes and referrals will remain separate from Hub merchants and Price Checker seller accounts.</p>
    </header>
    <section className="panel">
      <h3>Partner data source not connected</h3>
      <p className="notice">The inspected Price Checker schema does not contain partner programme or referral tables, and no approved partner source has been verified for this portal. This page is intentionally read-only and does not display placeholder counts or inferred partner records.</p>
      <p className="notice">This module can be completed once the authoritative partner system and its read-only integration contract are confirmed.</p>
    </section>
  </main>;
}

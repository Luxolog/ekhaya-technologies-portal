import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import ElevateConversionsClient from "./client";

export default async function ElevateConversionsPage() {
  await requirePortalOwner("elevate-conversions");
  return <>
    <div style={{maxWidth:1200,margin:"18px auto 0",padding:"0 24px"}}><Link href="/" style={{color:"#43d6c5"}}>← Owner dashboard</Link></div>
    <ElevateConversionsClient />
  </>;
}

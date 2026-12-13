import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import ElevateSubscriptionsClient from "./client";

export default async function ElevateSubscriptionsPage() {
  await requirePortalOwner("elevate-subscriptions");
  return <>
    <div style={{maxWidth:1440,margin:"18px auto 0",padding:"0 24px"}}><Link href="/" style={{color:"#43d6c5"}}>← Master Owner Dashboard</Link></div>
    <ElevateSubscriptionsClient />
  </>;
}

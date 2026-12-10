import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePortalOwner } from "@/lib/auth/owner";
import { getHubMerchants } from "@/lib/dashboard";
import HubOwnerActions from "./owner-actions";

export default async function HubMerchantDetailPage({ params }: { params: Promise<Record<string, string | string[] | undefined>> }) {
  const routeParams = await params;
  const merchantId = typeof routeParams.merchantId === "string" ? routeParams.merchantId : "";
  await requirePortalOwner("hub_merchant_profile", merchantId);
  const data = await getHubMerchants({ merchantId });
  const merchant = data?.merchants.find(item => item.id === merchantId);
  if (!merchant) notFound();

  return <main style={{maxWidth:1180,margin:"32px auto",padding:24,color:"#f5f8fb"}}>
    <Link href="/hub-merchants" style={{color:"#43d6c5"}}>← Hub merchants</Link>
    <header style={{margin:"24px 0"}}>
      <p style={{color:"#43d6c5",letterSpacing:".12em",fontSize:11}}>MERCHANT PROFILE</p>
      <h1 style={{fontSize:30,margin:"8px 0"}}>{merchant.name}</h1>
      <p style={{color:"#8da4bb"}}>{merchant.email ?? "No email"} · {merchant.emailVerified?"Email verified":"Email not verified"} · {merchant.accountStatus}</p>
    </header>
    <section className="grid">
      <article className="panel"><div className="metric-label">Plan</div><div className="metric-value" style={{fontSize:22}}>{merchant.plan}</div><div className="metric-note">{merchant.subscriptionStatus}</div></article>
      <article className="panel"><div className="metric-label">Stores</div><div className="metric-value">{merchant.stores.length}</div></article>
      <article className="panel"><div className="metric-label">Products</div><div className="metric-value">{merchant.stores.reduce((sum,store)=>sum+store.productCount,0)}</div></article>
      <article className="panel"><div className="metric-label">Last activity</div><div className="metric-note">{merchant.lastActivityAt?new Date(merchant.lastActivityAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"}):"No sign-in recorded"}</div></article>
    </section>
    <div className="section-head"><h2>Subscription and payment history</h2><span>Provider payloads and transaction secrets are not exposed</span></div>
    {merchant.subscriptionHistory.length===0?<section className="panel"><p className="notice">No subscription history found.</p></section>:
      <section style={{display:"grid",gap:14}}>{merchant.subscriptionHistory.map(subscription=><article className="panel" key={subscription.id}>
        <div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
          <div><h3 style={{margin:"0 0 6px"}}>{subscription.plan} plan</h3><p style={{color:"#8da4bb",margin:0,fontSize:13}}>{subscription.provider ?? "No provider"} · Started {new Date(subscription.createdAt).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"})}</p></div>
          <span style={{color:subscription.status==="active"?"#43d6c5":"#e9c27a"}}>{subscription.status}</span>
        </div>
        <p style={{color:"#8da4bb",fontSize:12}}>Current period: {subscription.currentPeriodStart?new Date(subscription.currentPeriodStart).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"}):"—"} to {subscription.currentPeriodEnd?new Date(subscription.currentPeriodEnd).toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg"}):"—"} · Cancel at period end: {subscription.cancelAtPeriodEnd?"Yes":"No"}</p>
        {subscription.payments.length===0?<p className="notice">No payment attempts recorded for this subscription.</p>:<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:12}}>
          <thead><tr>{["Provider","Amount","Status","Date"].map(label=><th key={label} style={th}>{label}</th>)}</tr></thead>
          <tbody>{subscription.payments.map(payment=><tr key={payment.id}><td style={td}>{payment.provider}</td><td style={td}>{payment.currency} {payment.amount.toFixed(2)}</td><td style={td}>{payment.status}</td><td style={td}>{new Date(payment.createdAt).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</td></tr>)}</tbody>
        </table></div>}
      </article>)}</section>}

    <div className="section-head"><h2>Stores and domains</h2><span>Owner oversight</span></div>
    {merchant.stores.length===0?<section className="panel"><p className="notice">This merchant has not created a store yet.</p></section>:
      <section style={{display:"grid",gap:14}}>{merchant.stores.map(store=><article className="panel" key={store.id}>
        <div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap"}}>
          <div><h3 style={{margin:"0 0 6px"}}>{store.name}</h3><p style={{color:"#8da4bb",margin:0,fontSize:13}}>{store.slug} · {store.productCount} products</p></div>
          <span style={{color:store.status==="published"?"#43d6c5":"#e9c27a"}}>{store.status}</span>
        </div>
        <div style={{marginTop:14,display:"grid",gap:8}}>
          {store.domains.length===0?<p style={{color:"#8da4bb",fontSize:13}}>No custom domains connected.</p>:store.domains.map(domain=><div key={domain.domain} style={{display:"flex",justifyContent:"space-between",gap:12,fontSize:13,flexWrap:"wrap"}}><span>{domain.domain}</span><span style={{color:"#8da4bb"}}>DNS: {domain.verificationStatus} · SSL: {domain.sslStatus}</span></div>)}
        </div>
      </article>)}</section>}
    <HubOwnerActions
      merchantId={merchant.id}
      accountStatus={merchant.accountStatus}
      stores={merchant.stores.map(store => ({id:store.id,name:store.name,status:store.status,canRestore:store.canRestore}))}
    />
  </main>;
}

const th={padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600,whiteSpace:"nowrap" as const};
const td={padding:"13px 10px",borderBottom:"1px solid #1b3043",verticalAlign:"top" as const};

import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { getHubSummary, getPriceCheckerSummary } from "@/lib/dashboard";
import LogoutButton from "./logout-button";

const products = [
  { key:"hub", title:"Ekhaya Hub", description:"Multi-tenant commerce platform for merchants to build, publish and manage their own online stores.", status:"Integration status shown below", detail:"Merchant, store and subscription oversight" },
  { key:"price-checker", title:"Ekhaya Price Checker", description:"Marketplace intelligence for sellers, including product price comparisons, search usage and credit management.", status:"Connected to shared Supabase project", detail:"Seller, subscriber and usage oversight" },
];

export default async function DashboardPage() {
  const { user } = await requirePortalOwner("overview");
  const [priceChecker, hub] = await Promise.all([getPriceCheckerSummary(), getHubSummary()]);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">E</div>
          <div><div className="brand-name">EKHAYA TECHNOLOGIES</div><div className="brand-sub">OWNER CONTROL CENTRE</div></div>
        </div>
        <div className="nav-label">Workspace</div>
        <a className="nav-item active" href="#">Overview</a>
        <Link className="nav-item" href="/hub-merchants">Hub merchants</Link>
        <Link className="nav-item" href="/sellers">Price Checker</Link>
        <div className="nav-label">Management</div>
        <Link className="nav-item" href="/sellers">Sellers</Link>
        <Link className="nav-item" href="/partners">Partners</Link>
        <Link className="nav-item" href="/audit-log">Audit log</Link>
        <a className="nav-item" href="#accounts">Accounts</a>
        <a className="nav-item" href="#billing">Platform billing</a>
        <a className="nav-item" href="#administration">Administration</a>
        <div className="sidebar-foot">One owner dashboard.<br/>Independent products. Shared oversight.</div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div><div className="eyebrow">Ekhaya Technologies</div><h1>Good day, Owner.</h1><div className="subheading">{user.email ?? "Authenticated owner"} · Secure control centre</div></div>
          <LogoutButton/>
        </header>

        <div className="section-head"><h2>Price Checker overview</h2><span>{priceChecker ? "Live data · existing Price Checker database" : "Waiting for server credentials or data access"}</span></div>
        {priceChecker ? <section className="grid" aria-label="Price Checker metrics">
          <article className="panel"><div className="metric-label">Seller accounts</div><div className="metric-value">{priceChecker.sellerAccounts}</div><div className="metric-note">{priceChecker.activeSellerAccounts} active · {priceChecker.suspendedSellerAccounts} suspended</div></article>
          <article className="panel"><div className="metric-label">Subscriptions</div><div className="metric-value">{priceChecker.subscriptions}</div><div className="metric-note">{priceChecker.activeSubscriptions} active · {priceChecker.pastDueSubscriptions} past due</div><div className="metric-note">{Object.entries(priceChecker.subscriptionPlanDistribution).map(([plan,count])=>`${plan}: ${count}`).join(" · ")}</div></article>
          <article className="panel"><div className="metric-label">Partners</div><div className="metric-value">{priceChecker.partners}</div><div className="metric-note">{priceChecker.activePartners} active · {priceChecker.pendingPartners} pending</div></article>
          <article className="panel"><div className="metric-label">Referrals</div><div className="metric-value">{priceChecker.referrals}</div><div className="metric-note">{priceChecker.searchesToday} searches and refreshes today</div></article>
        </section> : <section className="panel"><p className="notice">Price Checker summary is not available yet. The portal will not display placeholder counts as live data.</p></section>}

        <div className="section-head"><h2>Ekhaya Hub overview</h2><span>{hub ? `Live data · updated ${new Date(hub.generatedAt).toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg" })}` : "Waiting for signed Hub integration"}</span></div>
        {hub ? <section className="grid" aria-label="Ekhaya Hub metrics">
          <article className="panel"><div className="metric-label">Merchants</div><div className="metric-value">{hub.summary.merchantCount}</div><div className="metric-note">{hub.summary.verifiedMerchantCount} verified · {hub.summary.unverifiedMerchantCount} unverified · {hub.summary.registrationsToday} today</div></article>
          <article className="panel"><div className="metric-label">Stores</div><div className="metric-value">{hub.summary.storeCount}</div><div className="metric-note">{hub.summary.publishedStoreCount} published · {hub.summary.draftStoreCount} drafts · {hub.summary.suspendedStoreCount} suspended</div></article>
          <article className="panel"><div className="metric-label">Subscriptions</div><div className="metric-value">{hub.summary.subscriptionCounts.active}</div><div className="metric-note">{hub.summary.subscriptionCounts.trialing} trialing · {hub.summary.subscriptionCounts.pastDue} past due</div></article>
          <article className="panel"><div className="metric-label">Products & enquiries</div><div className="metric-value">{hub.summary.productCount}</div><div className="metric-note">{hub.summary.customerEnquiryCount} customer enquiries</div></article>
          <article className="panel"><div className="metric-label">Confirmed subscription revenue</div><div className="metric-value" style={{fontSize:22}}>R{Number(hub.summary.subscriptionPayments.confirmedRevenueZar).toLocaleString("en-ZA",{minimumFractionDigits:2,maximumFractionDigits:2})}</div><div className="metric-note">{hub.summary.subscriptionPayments.succeededCount} succeeded · {hub.summary.subscriptionPayments.pendingCount} pending · {hub.summary.subscriptionPayments.failedCount} failed</div></article>
        </section> : <section className="panel"><p className="notice">Hub remains separate from the Owner Portal database. Live merchant metrics will appear after the signed server-to-server credentials are configured.</p></section>}

        <div className="section-head"><h2>Connected platforms</h2><span>Independent products · central oversight</span></div>
        <section className="products">
          {products.map(product => <article className="panel product-card" id={product.key} key={product.key}>
            <div><div className="product-top"><div className="product-symbol">{product.key==="hub"?"H":"P"}</div><span className="status">{product.key==="hub" ? (hub ? "Connected · live summary" : "Awaiting signed Hub API credentials") : product.status}</span></div><h3>{product.title}</h3><p>{product.description}</p></div>
            <div className="product-foot"><span>{product.detail}</span><span>↗</span></div>
          </article>)}
        </section>

        <div className="section-head"><h2>Management centre</h2><span>Separate product workspaces</span></div>
        <section className="activity">
          <article className="panel" id="sellers"><h3>Price Checker sellers</h3><p className="notice">Seller accounts and subscriptions remain in Price Checker. They are not combined with Hub merchants or Partners.</p><Link href="/sellers" style={{color:"#43d6c5"}}>Open seller management →</Link></article>
          <article className="panel" id="partners"><h3>Partners</h3><p className="notice">Partner programmes, referrals and commission records remain separate from seller accounts and Hub merchant subscriptions.</p><Link href="/partners" style={{color:"#43d6c5"}}>Open partner management →</Link></article>
          <article className="panel" id="accounts"><h3>Accounts</h3><p className="notice">Secure product account linking will require proof of control of both accounts. Matching email addresses alone will not link accounts.</p></article>
          <article className="panel" id="billing"><h3>Platform billing</h3><p className="notice">Reserved for Ekhaya Technologies subscription revenue. Merchant sales and Price Checker customer payments remain in their respective products.</p></article>
          <article className="panel" id="administration"><h3>Administration & security</h3><p className="notice">Owner authorization is checked server-side against the isolated owner_portal schema. Sensitive actions will require confirmation, a reason and an audit record.</p><Link href="/audit-log" style={{color:"#43d6c5"}}>Review audit activity →</Link></article>
        </section>
      </main>
    </div>
  );
}

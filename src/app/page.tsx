import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { getHubSummary, getPosSummary } from "@/lib/dashboard";
import { getPriceCheckerSummary } from "@/lib/price-checker-summary";
import { getGroupActivity } from "@/lib/group-activity";
import LogoutButton from "./logout-button";

const platforms = [
  { key: "hub", name: "Ekhaya Hub", description: "Online stores, merchants, products and subscriptions.", href: "/hub-merchants", area: "Commerce" },
  { key: "pos", name: "Ekhaya POS", description: "Merchant businesses, recorded sales, products, stock and subscriptions.", href: "/pos", area: "Commerce" },
  { key: "price-checker", name: "Ekhaya Price Checker", description: "Marketplace sellers, searches, credits and usage.", href: "/price-checker", area: "Intelligence" },
  { key: "business-leads", name: "Ekhaya Business Leads", description: "Lead inventory, allocations, subscriptions and payments.", href: null, area: "Growth" },
  { key: "digital-solutions", name: "Digital Solutions", description: "Client projects, service delivery, support and renewals.", href: null, area: "Services" },
  { key: "future", name: "Future Ekhaya Products", description: "Register and connect new products through the master portal.", href: null, area: "Platform" },
];

function Metric({ label, value, note }: { label: string; value: string | number; note: string }) {
  return <article className="panel"><div className="metric-label">{label}</div><div className="metric-value">{value}</div><div className="metric-note">{note}</div></article>;
}

export default async function DashboardPage() {
  const { user } = await requirePortalOwner();
  const [priceChecker, hub, pos, activity] = await Promise.all([getPriceCheckerSummary(user.id), getHubSummary(), getPosSummary(), getGroupActivity()]);
  const connectedCount = Number(Boolean(priceChecker)) + Number(Boolean(hub)) + Number(Boolean(pos));
  const activeModules = platforms.length;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">E</div>
          <div><div className="brand-name">EKHAYA TECHNOLOGIES</div><div className="brand-sub">MASTER CONTROL CENTRE</div></div>
        </div>
        <div className="nav-label">Master workspace</div>
        <Link className="nav-item active" href="/">Overview</Link>
        <Link className="nav-item" href="#platforms">All platforms</Link>
        <Link className="nav-item" href="/hub">Hub overview</Link>
        <Link className="nav-item" href="/hub-merchants">Hub merchants</Link>
        <Link className="nav-item" href="/hub/stores">Hub stores</Link>
        <Link className="nav-item" href="/hub/subscriptions">Hub subscriptions</Link>
        <Link className="nav-item" href="/price-checker">Price Checker overview</Link>
        <Link className="nav-item" href="/sellers">Price Checker sellers</Link>
        <Link className="nav-item" href="/price-checker/usage">Price Checker usage</Link>
        <Link className="nav-item" href="/pos">POS overview</Link>
        <Link className="nav-item" href="/pos/businesses">POS businesses</Link>
        <Link className="nav-item" href="/pos/sales">POS sales</Link>
        <Link className="nav-item" href="/pos/subscriptions">POS subscriptions</Link>
        <Link className="nav-item" href="/partners">Partners & referrals</Link>
        <Link className="nav-item" href="/audit-log">Audit log</Link>
        <div className="nav-label">Group administration</div>
        <Link className="nav-item" href="/accounts">Customers & accounts</Link>
        <Link className="nav-item" href="/finance">Subscriptions & revenue</Link>
        <Link className="nav-item" href="/activity">Group activity centre</Link>
        <Link className="nav-item" href="#security">Security & access</Link>
        <div className="sidebar-foot">One master portal. Every Ekhaya product. Independent product data with central oversight.</div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div><div className="eyebrow">Ekhaya Technologies · Group administration</div><h1>Master Owner Dashboard</h1><div className="subheading">{user.email ?? "Authenticated owner"} · Owner-only control centre</div></div>
          <LogoutButton />
        </header>

        <section className="hero-panel">
          <div><div className="eyebrow">Platform command centre</div><h2>One view of the entire Ekhaya ecosystem.</h2><p>Monitor products, customers, merchants, subscriptions, platform activity and integration health from one secure administration workspace.</p></div>
          <div className="hero-status"><strong>{connectedCount} / {activeModules}</strong><span>product connections reporting data</span></div>
        </section>

        <div className="section-head"><h2>Group overview</h2><span>Only verified source data is shown</span></div>
        <section className="grid" aria-label="Group overview metrics">
          <Metric label="Products in master register" value={activeModules} note="Including products awaiting integration" />
          <Metric label="Connected data sources" value={connectedCount} note="Hub, POS and Price Checker source checks" />
          <Metric label="Price Checker sellers" value={priceChecker?.sellerAccounts ?? "—"} note={priceChecker ? `${priceChecker.activeSellerAccounts} active accounts` : "Live connection unavailable"} />
          <Metric label="Price Checker subscriptions" value={priceChecker?.subscriptions ?? "—"} note={priceChecker ? `${priceChecker.activeSubscriptions} active subscriptions` : "Live connection unavailable"} />
          <Metric label="Price Checker API requests today" value={priceChecker?.usageRequestsToday ?? "—"} note={priceChecker ? "Exact count from the API usage ledger" : "Live connection unavailable"} />
          <Metric label="Hub merchants" value={hub?.summary.merchantCount ?? "—"} note={hub ? `${hub.summary.storeCount} stores registered` : "Signed Hub connection not configured"} />
          <Metric label="Hub subscription revenue" value={hub?.summary.subscriptionPayments ? `R${Number(hub.summary.subscriptionPayments.confirmedRevenueZar).toLocaleString("en-ZA",{minimumFractionDigits:2,maximumFractionDigits:2})}` : "—"} note={hub?.summary.subscriptionPayments ? "Confirmed Hub subscription payments only; not POS merchant sales" : "Hub payment summary unavailable"} />
          <Metric label="Hub subscription payments" value={hub?.summary.subscriptionPayments?.succeededCount ?? "—"} note={hub?.summary.subscriptionPayments ? `${hub.summary.subscriptionPayments.pendingCount} pending · ${hub.summary.subscriptionPayments.failedCount} failed` : "Hub payment summary unavailable"} />
          <Metric label="POS businesses" value={pos?.summary.businessCount ?? "—"} note={pos ? `${pos.summary.activeBusinessCount} active businesses` : "Signed POS connection not configured"} />
          <Metric label="POS active subscriptions" value={pos?.summary.activeSubscriptions ?? "—"} note={pos ? `${pos.summary.pastDueSubscriptions} past due` : "Signed POS connection not configured"} />
          <Metric label="POS sales today" value={pos ? `R${Number(pos.summary.salesToday).toLocaleString("en-ZA",{minimumFractionDigits:2,maximumFractionDigits:2})}` : "—"} note={pos ? `${pos.summary.transactionsToday} paid transactions` : "POS data unavailable"} />
        </section>

        <div className="section-head" id="platforms"><h2>All Ekhaya platforms</h2><span>Master product register</span></div>
        <section className="platform-grid">
          {platforms.map((platform) => {
            const connected = platform.key === "hub" ? Boolean(hub) : platform.key === "price-checker" ? Boolean(priceChecker) : platform.key === "pos" ? Boolean(pos) : false;
            return <article className="panel platform-card" key={platform.key}>
              <div className="platform-heading"><span className="platform-icon">{platform.name.split(" ").map(word => word[0]).slice(0, 2).join("")}</span><span className={connected ? "status status-live" : "status"}>{connected ? "Connected · data available" : "Integration required"}</span></div>
              <div><div className="platform-area">{platform.area}</div><h3>{platform.name}</h3><p>{platform.description}</p></div>
              <div className="product-foot">{platform.href ? <Link href={platform.href}>Open administration →</Link> : <span>Master module reserved</span>}<span>{connected ? "Live summary" : "Not reporting"}</span></div>
            </article>;
          })}
        </section>

        <div className="section-head"><h2>Recent platform activity</h2><span>Hub, POS and Price Checker · latest 30 days</span></div>
        <section className="panel" style={{marginBottom:22,overflowX:"auto"}}>
          {!activity.events.length ? <p className="notice">No recent events are available, or one or more sources are not connected. Check the Group Activity Centre for source health.</p> : <table style={{width:"100%",borderCollapse:"collapse",textAlign:"left",fontSize:13}}><thead><tr>{["Source","Activity","Outcome","When"].map(x=><th key={x} style={{padding:"12px 10px",borderBottom:"1px solid #294257",color:"#8da4bb",fontWeight:600}}>{x}</th>)}</tr></thead><tbody>{activity.events.slice(0,6).map(event=><tr key={event.id}><td style={{padding:"12px 10px",borderBottom:"1px solid #1b3043"}}>{event.source==="ekhaya-hub"?"Hub":event.source==="ekhaya-pos"?"POS":event.source==="price-checker"?"Price Checker":"Owner Portal"}</td><td style={{padding:"12px 10px",borderBottom:"1px solid #1b3043"}}>{event.description}</td><td style={{padding:"12px 10px",borderBottom:"1px solid #1b3043"}}>{event.outcome}</td><td style={{padding:"12px 10px",borderBottom:"1px solid #1b3043"}}>{new Date(event.created_at).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg"})}</td></tr>)}</tbody></table>}
          <p style={{marginTop:12}}><Link href="/activity">Open full activity centre →</Link></p>
        </section>

        <div className="section-head"><h2>Operational administration</h2><span>Group-wide capabilities</span></div>
        <section className="activity">
          <article className="panel" id="customers"><h3>Customers & account directory</h3><p className="notice">A unified view of linked identities and product access. Account linking must be verified in each product; matching email addresses alone are not proof of ownership.</p></article>
          <article className="panel" id="subscriptions"><h3>Subscriptions & revenue</h3><p className="notice">Consolidated subscription oversight with separate ledgers for Ekhaya platform subscriptions, Hub merchant subscriptions and Price Checker customer payments.</p></article>
          <article className="panel" id="activity"><h3>Activity & audit trail</h3><p className="notice">A central audit view for owner access, integration health and administrative events, with source product and outcome recorded.</p></article>
          <article className="panel" id="security"><h3>Security & access control</h3><p className="notice">Owner-only server authorization, least-privilege product connections, protected secrets and auditable administrative actions.</p></article>
        </section>
        <p className="footer-note">Product records and transaction data remain in their source systems. The master portal provides central oversight and does not combine independent payment or customer ledgers.</p>
      </main>
    </div>
  );
}

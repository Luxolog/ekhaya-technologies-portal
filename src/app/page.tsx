const metrics = [
  { label: "Connected platforms", value: "02", note: "Hub and Price Checker" },
  { label: "Integration health", value: "Pending", note: "Awaiting dedicated API credentials" },
  { label: "Owner controls", value: "01", note: "Portal owner role planned" },
  { label: "Platform billing", value: "Separate", note: "Kept distinct from product payments" },
];

export default function DashboardPage() {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">E</div>
          <div><div className="brand-name">EKHAYA TECHNOLOGIES</div><div className="brand-sub">OWNER CONTROL CENTRE</div></div>
        </div>
        <div className="nav-label">Workspace</div>
        <a className="nav-item active" href="#"><span className="nav-icon">◈</span>Overview</a>
        <a className="nav-item" href="#hub"><span className="nav-icon">▦</span>Ekhaya Hub</a>
        <a className="nav-item" href="#price-checker"><span className="nav-icon">⌕</span>Price Checker</a>
        <div className="nav-label">Management</div>
        <a className="nav-item" href="#accounts"><span className="nav-icon">◎</span>Accounts</a>
        <a className="nav-item" href="#billing"><span className="nav-icon">◇</span>Platform billing</a>
        <a className="nav-item" href="#administration"><span className="nav-icon">⚙</span>Administration</a>
        <div className="sidebar-foot">One owner dashboard.<br/>Independent products. Shared oversight.</div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div><div className="eyebrow">Ekhaya Technologies</div><h1>Good day, Owner.</h1><div className="subheading">Your platforms, viewed from one secure control centre.</div></div>
          <div className="owner-chip">OWNER WORKSPACE · FOUNDATION</div>
        </header>

        <section className="grid" aria-label="Platform overview">
          {metrics.map((metric) => <article className="panel" key={metric.label}>
            <div className="metric-label">{metric.label}</div><div className="metric-value">{metric.value}</div><div className="metric-note">{metric.note}</div>
          </article>)}
        </section>

        <div className="section-head"><h2>Your platforms</h2><span>Independent applications · Central oversight</span></div>
        <section className="products">
          <article className="panel product-card" id="hub">
            <div><div className="product-top"><div className="product-symbol">H</div><span className="status">Integration pending</span></div><h3>Ekhaya Hub</h3><p>Multi-tenant commerce platform for merchants to build, publish and manage their own online stores.</p></div>
            <div className="product-foot"><span>Merchant and store oversight</span><span>↗</span></div>
          </article>
          <article className="panel product-card" id="price-checker">
            <div><div className="product-top"><div className="product-symbol">P</div><span className="status">Integration pending</span></div><h3>Ekhaya Price Checker</h3><p>Marketplace intelligence for sellers, including product price comparisons, search usage and credit management.</p></div>
            <div className="product-foot"><span>Subscriber and usage oversight</span><span>↗</span></div>
          </article>
        </section>

        <div className="section-head"><h2>Management centre</h2><span>Portal modules</span></div>
        <section className="activity">
          <article className="panel" id="accounts"><h3>Accounts</h3><p className="notice">Secure product account linking will require proof of control of both accounts. Matching email addresses alone will not link accounts.</p></article>
          <article className="panel" id="billing"><h3>Platform billing</h3><p className="notice">Reserved for Ekhaya Technologies subscription revenue. Merchant sales and Price Checker customer payments remain in their respective products.</p></article>
          <article className="panel" id="administration"><h3>Administration & security</h3><p className="notice">Owner authorization, audit history, integration credentials and security settings will be managed here after the portal database is provisioned.</p></article>
          <article className="panel"><h3>Integration status</h3><div className="activity-row"><span>Ekhaya Hub API</span><span>Not connected</span></div><div className="activity-row"><span>Price Checker API</span><span>Not connected</span></div><div className="activity-row"><span>Portal database</span><span>Not provisioned</span></div></article>
        </section>
      </main>
    </div>
  );
}

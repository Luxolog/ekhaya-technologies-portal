import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { createAdminClient } from "@/lib/supabase/admin";
import { getHubSummary, getPosSummary } from "@/lib/dashboard";

function money(value: number | string) {
  return `R${Number(value).toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function Metric({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return <article className="panel"><div className="metric-label">{label}</div><div className="metric-value">{value}</div>{note ? <div className="metric-note">{note}</div> : null}</article>;
}

export default async function FinancePage() {
  await requirePortalOwner();
  const admin = createAdminClient();
  const [hub, pos, completed, pending, failed, refunded] = await Promise.all([
    getHubSummary(),
    getPosSummary(),
    admin.from("payment_transactions").select("amount, paid_at").eq("status", "complete").order("paid_at", { ascending: false }).limit(500),
    admin.from("payment_transactions").select("id", { count: "exact", head: true }).eq("status", "pending"),
    admin.from("payment_transactions").select("id", { count: "exact", head: true }).eq("status", "failed"),
    admin.from("payment_transactions").select("id", { count: "exact", head: true }).eq("status", "refunded"),
  ]);
  const completedRows = completed.error ? [] : completed.data ?? [];
  const completedSampleTotal = completedRows.reduce((sum, row) => sum + Number(row.amount ?? 0), 0);
  const financeUnavailable = Boolean(completed.error);

  return <main style={{ maxWidth: 1440, margin: "32px auto", padding: 24, color: "#f5f8fb" }}>
    <Link href="/" style={{ color: "#43d6c5" }}>← Owner dashboard</Link>
    <header style={{ margin: "24px 0" }}>
      <p style={{ color: "#43d6c5", letterSpacing: ".12em", fontSize: 11 }}>EKHAYA TECHNOLOGIES · GROUP ADMINISTRATION</p>
      <h1 style={{ fontSize: 30, margin: "8px 0" }}>Subscriptions & financial overview</h1>
      <p style={{ color: "#8da4bb" }}>Separate product ledgers. Only completed Price Checker payments and confirmed Hub subscription payments are treated as platform receipts.</p>
    </header>

    <div className="section-head"><h2>Ekhaya platform receipts</h2><span>Price Checker source ledger</span></div>
    {financeUnavailable ? <section className="panel"><p className="notice">Price Checker payment ledger could not be read. Check the server-side service-role connection and database permissions.</p></section> : <>
      <section className="grid">
        <Metric label="Completed payment records sampled" value={completedRows.length} note="Latest 500 completed records at most" />
        <Metric label="Completed value in sample" value={money(completedSampleTotal)} note="Sample only; not a lifetime total when 500 records are returned" />
        <Metric label="Pending payments" value={pending.count ?? "—"} />
        <Metric label="Failed payments" value={failed.count ?? "—"} />
        <Metric label="Refunded payments" value={refunded.count ?? "—"} />
      </section>
    </>}

    <div className="section-head"><h2>Hub subscription receipts</h2><span>Merchant subscription payment ledger</span></div>
    {hub?.summary.subscriptionPayments ? <section className="grid">
      <Metric label="Confirmed Hub subscription revenue" value={money(hub.summary.subscriptionPayments.confirmedRevenueZar)} />
      <Metric label="Successful subscription payments" value={hub.summary.subscriptionPayments.succeededCount} />
      <Metric label="Pending subscription payments" value={hub.summary.subscriptionPayments.pendingCount} />
      <Metric label="Failed subscription payments" value={hub.summary.subscriptionPayments.failedCount} />
    </section> : <section className="panel"><p className="notice">Hub subscription payment summary is not connected or unavailable.</p></section>}

    <div className="section-head"><h2>POS merchant-recorded sales</h2><span>Not Ekhaya platform revenue</span></div>
    {pos ? <section className="grid">
      <Metric label="Sales recorded today" value={money(pos.summary.salesToday)} note={`${pos.summary.transactionsToday} paid transactions`} />
      <Metric label="Sales recorded this month" value={money(pos.summary.salesThisMonth)} note={`${pos.summary.transactionsThisMonth} paid transactions`} />
      <Metric label="All-time recorded merchant sales" value={money(pos.summary.allTimeSales)} note="Merchant sales recorded in POS; not subscription receipts" />
    </section> : <section className="panel"><p className="notice">POS sales summary is not connected or unavailable.</p></section>}

    <p className="footer-note">The ledgers remain separate. This page does not add merchant sales to Ekhaya subscription revenue, infer revenue from active subscriptions, or treat pending payments as receipts. Price Checker completed value is a latest-record sample capped at 500 until a database-side aggregate is added.</p>
  </main>;
}

import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";

const workspaces = [
  { title: "Client Management", detail: "Register businesses, contacts, engagements and account status.", href: "/business-consultancy/clients", icon: "01" },
  { title: "Business Assessment", detail: "Run the structured 50-question health assessment and calculate category scores.", href: "/business-consultancy/assessments", icon: "02" },
  { title: "Reports & Recommendations", detail: "Turn assessment findings into a client-ready improvement report.", href: "/business-consultancy/reports", icon: "03" },
  { title: "90-Day Action Plans", detail: "Assign actions, owners, due dates and implementation status.", href: "/business-consultancy/action-plans", icon: "04" },
  { title: "KPIs & Monthly Reviews", detail: "Track business performance, review progress and record monthly outcomes.", href: "/business-consultancy/performance", icon: "05" },
  { title: "Engagements & Proposals", detail: "Manage service packages, proposals, fees and delivery stages.", href: "/business-consultancy/engagements", icon: "06" },
];

const stages = ["Prospect", "Assessment", "Findings", "90-Day Plan", "Implementation", "Monthly Review"];

export default async function BusinessConsultancyPage() {
  await requirePortalOwner();

  return (
    <main className="min-h-screen bg-[#f5f7fa] px-5 py-8 text-slate-900 md:px-10">
      <div className="mx-auto max-w-7xl">
        <Link href="/" className="text-sm font-medium text-slate-500 hover:text-slate-900">← Ekhaya Technologies Owner Portal</Link>
        <header className="mt-6 flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Ekhaya Technologies · Services</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">Business Consultancy</h1>
            <p className="mt-3 max-w-2xl text-slate-600">A workspace to assess client businesses, identify gaps, build improvement plans and manage implementation through measurable results.</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
            <span className="font-semibold text-slate-800">System foundation</span><br />Client data and workflows are being built
          </div>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Client businesses", "0", "Registered in the system"],
            ["Assessments", "0", "Completed or in progress"],
            ["Action plans", "0", "Active improvement plans"],
            ["Reviews due", "0", "Monthly client reviews"],
          ].map(([label, value, note]) => (
            <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">{label}</p><p className="mt-3 text-3xl font-bold">{value}</p><p className="mt-1 text-xs text-slate-400">{note}</p>
            </article>
          ))}
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div><h2 className="text-xl font-semibold">Client delivery workflow</h2><p className="mt-1 text-sm text-slate-500">The intended end-to-end consultancy process</p></div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Six stages</span>
          </div>
          <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
            {stages.map((stage, i) => <div key={stage} className="rounded-xl bg-slate-50 p-4"><span className="text-xs font-bold text-emerald-700">0{i + 1}</span><p className="mt-2 text-sm font-semibold">{stage}</p></div>)}
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-4"><h2 className="text-xl font-semibold">Consultancy workspace</h2><p className="mt-1 text-sm text-slate-500">Core modules planned for the operating system.</p></div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {workspaces.map((item) => <article key={item.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-emerald-300">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-sm font-bold text-emerald-800">{item.icon}</span>
              <h3 className="mt-4 font-semibold">{item.title}</h3><p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">{item.detail}</p>
              <Link href={item.href} className="mt-4 inline-block text-sm font-semibold text-emerald-700 hover:text-emerald-900">Open module →</Link>
            </article>)}
          </div>
        </section>

        <footer className="mt-10 border-t border-slate-200 py-5 text-xs text-slate-400">Owner-only workspace · No client records or live product data are shown until connected to the system database.</footer>
      </div>
    </main>
  );
}

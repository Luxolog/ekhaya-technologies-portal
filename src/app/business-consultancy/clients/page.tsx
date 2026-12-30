import { createAdminClient } from "@/lib/supabase/admin";
import { requirePortalOwner } from "@/lib/auth/owner";
import Link from "next/link";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

async function createClientAction(formData: FormData) {
  "use server";
  const { user } = await requirePortalOwner("business-consultancy-clients-create");
  const businessName = String(formData.get("business_name") ?? "").trim();
  const contactName = String(formData.get("contact_name") ?? "").trim();
  if (!businessName || !contactName) redirect("/business-consultancy/clients?error=required");

  const admin = createAdminClient();
  const { error } = await admin.from("consultancy_clients").insert({
    business_name: businessName,
    contact_name: contactName,
    email: String(formData.get("email") ?? "").trim() || null,
    phone: String(formData.get("phone") ?? "").trim() || null,
    industry: String(formData.get("industry") ?? "").trim() || null,
    location: String(formData.get("location") ?? "").trim() || null,
    business_size: String(formData.get("business_size") ?? "").trim() || null,
    notes: String(formData.get("notes") ?? "").trim() || null,
    created_by: user.id,
  });
  if (error) redirect("/business-consultancy/clients?error=save");
  redirect("/business-consultancy/clients?created=1");
}

export default async function ConsultancyClientsPage() {
  await requirePortalOwner("business-consultancy-clients");
  const admin = createAdminClient();
  const { data: clients, error } = await admin.from("consultancy_clients")
    .select("id,business_name,contact_name,email,industry,location,status,created_at")
    .order("created_at", { ascending: false }).limit(100);

  return <main className="shell"><aside className="sidebar">
    <div className="brand"><div className="brand-mark">E</div><div><div className="brand-name">EKHAYA TECHNOLOGIES</div><div className="brand-sub">BUSINESS CONSULTANCY</div></div></div>
    <div className="nav-label">Consultancy system</div><Link className="nav-item" href="/business-consultancy">Overview</Link><Link className="nav-item active" href="/business-consultancy/clients">Client businesses</Link>
  </aside><section className="main">
    <Link href="/business-consultancy" className="subheading">← Consultancy workspace</Link>
    <header className="topbar" style={{marginTop:24}}><div><div className="eyebrow">Client CRM</div><h1>Client businesses</h1><div className="subheading">Create and manage the businesses you consult with.</div></div><span className="owner-chip">{clients?.length ?? 0} records loaded</span></header>
    <section className="panel">
      <h2>Register a business client</h2><p className="notice">Capture basic business and contact details to start the consultancy relationship.</p>
      <form action={createClientAction} className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="text-sm">Business name *<input required name="business_name" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white" /></label>
        <label className="text-sm">Primary contact *<input required name="contact_name" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white" /></label>
        <label className="text-sm">Email<input type="email" name="email" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white" /></label>
        <label className="text-sm">Phone<input name="phone" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white" /></label>
        <label className="text-sm">Industry<input name="industry" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white" /></label>
        <label className="text-sm">Location<input name="location" placeholder="Town / city" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white" /></label>
        <label className="text-sm">Business size<select name="business_size" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"><option value="">Not specified</option><option>Solo</option><option>1–5 staff</option><option>6–20 staff</option><option>21–50 staff</option><option>50+ staff</option></select></label>
        <label className="text-sm md:col-span-2">Initial notes<textarea name="notes" rows={3} className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white" /></label>
        <div className="md:col-span-2"><button className="rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950" type="submit">Save client business</button></div>
      </form>
    </section>
    <div className="section-head"><h2>Registered client businesses</h2><span>Latest 100 records</span></div>
    {error ? <p className="notice">Client data could not be loaded. Confirm that the consultancy migration has been applied to the approved development database.</p> : <div className="grid grid-cols-1 gap-3">
      {(clients ?? []).map(client => <article key={client.id} className="panel"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3>{client.business_name}</h3><p className="notice">{client.contact_name}{client.industry ? " · " + client.industry : ""}{client.location ? " · " + client.location : ""}</p><p className="text-xs text-slate-400">{client.email ?? "No email provided"}</p></div><span className="owner-chip">{client.status}</span></div></article>)}
      {!clients?.length && <article className="panel"><p className="notice">No clients registered yet. Use the form above to add the first business.</p></article>}
    </div>}
  </section></main>;
}

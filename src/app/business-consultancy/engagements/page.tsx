import { createAdminClient } from "@/lib/supabase/admin";
import { requirePortalOwner } from "@/lib/auth/owner";
import Link from "next/link";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

async function createEngagement(formData:FormData){
  "use server";
  const {user}=await requirePortalOwner("business-consultancy-engagement-create");
  const clientId=String(formData.get("client_id")??"");
  const title=String(formData.get("title")??"").trim();
  if(!clientId||!title)return;
  const fee=String(formData.get("fee")??"").trim();
  const {error}=await createAdminClient().from("consultancy_engagements").insert({client_id:clientId,title,package_name:String(formData.get("package_name")??"").trim()||null,fee_zar:fee?Number(fee):null,status:String(formData.get("status")??"proposed"),start_date:String(formData.get("start_date")??"")||null,target_end_date:String(formData.get("target_end_date")??"")||null,notes:String(formData.get("notes")??"").trim()||null,created_by:user.id});
  if(error)redirect("/business-consultancy/engagements?error=save");
  redirect("/business-consultancy/engagements?created=1");
}

export default async function EngagementsPage(){
  await requirePortalOwner("business-consultancy-engagements");
  const admin=createAdminClient();
  const {data:clients}=await admin.from("consultancy_clients").select("id,business_name").order("business_name");
  const {data:items,error}=await admin.from("consultancy_engagements").select("id,title,package_name,fee_zar,status,start_date,target_end_date,notes,consultancy_clients(business_name)").order("created_at",{ascending:false}).limit(100);
  return <main className="shell"><aside className="sidebar"><div className="brand"><div className="brand-mark">E</div><div><div className="brand-name">EKHAYA TECHNOLOGIES</div><div className="brand-sub">BUSINESS CONSULTANCY</div></div></div><div className="nav-label">Consultancy system</div><Link className="nav-item" href="/business-consultancy">Overview</Link><Link className="nav-item active" href="/business-consultancy/engagements">Engagements</Link></aside>
  <section className="main"><Link href="/business-consultancy" className="subheading">← Consultancy workspace</Link><header className="topbar" style={{marginTop:24}}><div><div className="eyebrow">Client services & fees</div><h1>Engagements & Proposals</h1><div className="subheading">Track consultancy work, proposed packages, fees and delivery periods.</div></div></header>
  <section className="panel"><h2>Register an engagement</h2><form action={createEngagement} className="mt-4 grid gap-4 md:grid-cols-2"><label className="text-sm">Client<select required name="client_id" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"><option value="">Choose client</option>{(clients??[]).map(c=><option key={c.id} value={c.id}>{c.business_name}</option>)}</select></label><label className="text-sm">Engagement title<input required name="title" placeholder="Business improvement programme" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"/></label><label className="text-sm">Package / service<input name="package_name" placeholder="Assessment, transformation, monthly partnership" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"/></label><label className="text-sm">Fee (ZAR)<input type="number" min="0" step="0.01" name="fee" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"/></label><label className="text-sm">Status<select name="status" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"><option value="proposed">Proposed</option><option value="approved">Approved</option><option value="in_progress">In progress</option><option value="on_hold">On hold</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label><label className="text-sm">Start date<input type="date" name="start_date" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"/></label><label className="text-sm">Target end date<input type="date" name="target_end_date" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"/></label><label className="text-sm md:col-span-2">Notes<textarea rows={3} name="notes" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"/></label><button className="rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 md:col-span-2">Save engagement</button></form></section>
  <div className="section-head"><h2>Engagement register</h2><span>Latest 100</span></div>{error?<p className="notice">Engagements could not be loaded. Confirm migration and database access.</p>:<div className="grid grid-cols-1 gap-3">{(items??[]).map(e=><article key={e.id} className="panel"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-semibold">{e.title}</h2><p className="notice">{(e.consultancy_clients as unknown as {business_name:string}|null)?.business_name??"Client"} · {e.package_name??"Service not specified"}</p></div><span className="owner-chip">{e.status}</span></div><p className="mt-3 font-semibold">{e.fee_zar==null?"Fee not set":"R"+Number(e.fee_zar).toLocaleString("en-ZA",{minimumFractionDigits:2})}</p><p className="notice">{e.start_date??"Start TBD"} – {e.target_end_date??"End TBD"}</p>{e.notes&&<p className="notice mt-2">{e.notes}</p>}</article>)}</div>}
  </section></main>;
}

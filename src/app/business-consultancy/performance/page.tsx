import { createAdminClient } from "@/lib/supabase/admin";
import { requirePortalOwner } from "@/lib/auth/owner";
import Link from "next/link";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

async function saveReview(formData:FormData){
  "use server";
  const {user}=await requirePortalOwner("business-consultancy-kpi-review-create");
  const clientId=String(formData.get("client_id")??"");
  if(!clientId)return;
  const n=(key:string)=>{const v=String(formData.get(key)??"").trim();return v===""?null:Number(v)};
  const admin=createAdminClient();
  const {error}=await admin.from("consultancy_kpi_reviews").insert({client_id:clientId,review_date:String(formData.get("review_date")??"")||new Date().toISOString().slice(0,10),revenue_zar:n("revenue"),expenses_zar:n("expenses"),profit_zar:n("profit"),leads_count:n("leads"),new_customers:n("new_customers"),repeat_customers:n("repeat_customers"),conversion_rate:n("conversion"),stock_loss_zar:n("stock_loss"),staff_count:n("staff"),notes:String(formData.get("notes")??"").trim()||null,created_by:user.id});
  if(error)redirect("/business-consultancy/performance?error=save");
  redirect("/business-consultancy/performance?created=1");
}

export default async function PerformancePage(){
  await requirePortalOwner("business-consultancy-performance");
  const admin=createAdminClient();
  const {data:clients}=await admin.from("consultancy_clients").select("id,business_name").order("business_name");
  const {data:reviews,error}=await admin.from("consultancy_kpi_reviews").select("id,review_date,revenue_zar,expenses_zar,profit_zar,leads_count,new_customers,repeat_customers,conversion_rate,stock_loss_zar,staff_count,notes,consultancy_clients(business_name)").order("review_date",{ascending:false}).limit(100);
  return <main className="shell"><aside className="sidebar"><div className="brand"><div className="brand-mark">E</div><div><div className="brand-name">EKHAYA TECHNOLOGIES</div><div className="brand-sub">BUSINESS CONSULTANCY</div></div></div><div className="nav-label">Consultancy system</div><Link className="nav-item" href="/business-consultancy">Overview</Link><Link className="nav-item active" href="/business-consultancy/performance">KPI Reviews</Link></aside>
  <section className="main"><Link href="/business-consultancy" className="subheading">← Consultancy workspace</Link><header className="topbar" style={{marginTop:24}}><div><div className="eyebrow">Measure and improve</div><h1>KPI & Monthly Reviews</h1><div className="subheading">Capture client performance indicators over time and review progress against improvement work.</div></div></header>
  <section className="panel"><h2>Record a performance review</h2><form action={saveReview} className="mt-4 grid gap-4 md:grid-cols-3"><label className="text-sm md:col-span-2">Client<select required name="client_id" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"><option value="">Choose client</option>{(clients??[]).map(c=><option key={c.id} value={c.id}>{c.business_name}</option>)}</select></label><label className="text-sm">Review date<input type="date" name="review_date" defaultValue={new Date().toISOString().slice(0,10)} className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"/></label>
  {([["revenue","Revenue (R)"],["expenses","Expenses (R)"],["profit","Profit (R)"],["leads","Leads"],["new_customers","New customers"],["repeat_customers","Repeat customers"],["conversion","Conversion rate (%)"],["stock_loss","Stock loss (R)"],["staff","Staff count"]] as const).map(([name,label])=><label key={name} className="text-sm">{label}<input type="number" step="0.01" min="0" name={name} className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"/></label>)}
  <label className="text-sm md:col-span-3">Review notes<textarea rows={3} name="notes" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"/></label><button className="rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 md:col-span-3">Save KPI review</button></form></section>
  <div className="section-head"><h2>Recorded reviews</h2><span>Latest 100</span></div>{error?<p className="notice">Reviews could not be loaded. Confirm database migration and access.</p>:<div className="grid grid-cols-1 gap-3">{(reviews??[]).map(r=><article key={r.id} className="panel"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="font-semibold">{(r.consultancy_clients as unknown as {business_name:string}|null)?.business_name??"Client"}</h2><p className="notice">{r.review_date}</p></div><span className="owner-chip">{r.revenue_zar==null?"Revenue not recorded":"Revenue R"+Number(r.revenue_zar).toLocaleString("en-ZA")}</span></div><div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">{[["Expenses",r.expenses_zar],["Profit",r.profit_zar],["Leads",r.leads_count],["New customers",r.new_customers],["Repeat customers",r.repeat_customers],["Conversion",r.conversion_rate==null?null:r.conversion_rate+"%"],["Stock loss",r.stock_loss_zar],["Staff",r.staff_count]].map(([label,value])=><div key={String(label)} className="rounded-lg bg-slate-900/50 p-3"><p className="text-xs text-slate-400">{label}</p><p className="mt-1 font-semibold">{value==null?"—":String(value)}</p></div>)}</div>{r.notes&&<p className="notice mt-3">{r.notes}</p>}</article>)}</div>}
  </section></main>;
}

import { createAdminClient } from "@/lib/supabase/admin";
import { requirePortalOwner } from "@/lib/auth/owner";
import Link from "next/link";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

async function createPlan(formData: FormData) {
  "use server";
  const {user}=await requirePortalOwner("business-consultancy-action-plan-create");
  const client_id=String(formData.get("client_id")??"");
  const title=String(formData.get("title")??"90-Day Business Improvement Plan").trim();
  if(!client_id||!title)return;
  const admin=createAdminClient();
  const {data:plan,error}=await admin.from("consultancy_action_plans").insert({client_id,title,status:"active",start_date:String(formData.get("start_date")??"")||null,target_end_date:String(formData.get("target_end_date")??"")||null,created_by:user.id}).select("id").single();
  if(error||!plan)redirect("/business-consultancy/action-plans?error=create");
  const defaults=[
    ["Stabilise: address urgent risks and cash flow","high",30],
    ["Improve: streamline sales and daily operations","medium",60],
    ["Grow: implement measurable growth priorities","medium",90]
  ];
  await admin.from("consultancy_plan_actions").insert(defaults.map(([title,priority,days],i)=>({plan_id:plan.id,title,priority,due_date:null,sort_order:i,description:String(title)})));
  redirect("/business-consultancy/action-plans?created=1");
}

async function updateAction(formData: FormData) {
  "use server";
  await requirePortalOwner("business-consultancy-action-update");
  const id=String(formData.get("action_id")??"");
  const status=String(formData.get("status")??"not_started");
  const progress=Number(formData.get("progress")??0);
  if(!id||!["not_started","in_progress","blocked","completed"].includes(status)||progress<0||progress>100)return;
  await createAdminClient().from("consultancy_plan_actions").update({status,progress_percent:progress,updated_at:new Date().toISOString()}).eq("id",id);
  redirect("/business-consultancy/action-plans");
}

export default async function ActionPlansPage(){
  await requirePortalOwner("business-consultancy-action-plans");
  const admin=createAdminClient();
  const {data:clients}=await admin.from("consultancy_clients").select("id,business_name").order("business_name");
  const {data:plans,error}=await admin.from("consultancy_action_plans").select("id,title,status,start_date,target_end_date,consultancy_clients(business_name),consultancy_plan_actions(id,title,status,progress_percent,priority)").order("created_at",{ascending:false}).limit(50);
  return <main className="shell"><aside className="sidebar"><div className="brand"><div className="brand-mark">E</div><div><div className="brand-name">EKHAYA TECHNOLOGIES</div><div className="brand-sub">BUSINESS CONSULTANCY</div></div></div><div className="nav-label">Consultancy system</div><Link className="nav-item" href="/business-consultancy">Overview</Link><Link className="nav-item active" href="/business-consultancy/action-plans">90-Day Plans</Link></aside>
  <section className="main"><Link href="/business-consultancy" className="subheading">← Consultancy workspace</Link><header className="topbar" style={{marginTop:24}}><div><div className="eyebrow">Implementation tracker</div><h1>90-Day Action Plans</h1><div className="subheading">Turn assessment findings into owned, tracked improvement work.</div></div></header>
  <section className="panel"><h2>Create an improvement plan</h2><form action={createPlan} className="mt-4 grid gap-4 md:grid-cols-2"><label className="text-sm">Client<select required name="client_id" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"><option value="">Choose client</option>{(clients??[]).map(c=><option key={c.id} value={c.id}>{c.business_name}</option>)}</select></label><label className="text-sm">Plan title<input name="title" defaultValue="90-Day Business Improvement Plan" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"/></label><label className="text-sm">Start date<input type="date" name="start_date" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"/></label><label className="text-sm">Target completion<input type="date" name="target_end_date" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"/></label><button className="rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 md:col-span-2" type="submit">Create plan with starter milestones</button></form></section>
  <div className="section-head"><h2>Active and recent plans</h2><span>Latest 50</span></div>{error?<p className="notice">Could not load plans. Apply the consultancy database migration first.</p>:<div className="grid grid-cols-1 gap-4">{(plans??[]).map(p=><article key={p.id} className="panel"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="text-lg font-semibold">{p.title}</h2><p className="notice">{(p.consultancy_clients as unknown as {business_name:string}|null)?.business_name??"Client"} · {p.status}</p></div><span className="owner-chip">{p.start_date??"Start not set"} – {p.target_end_date??"End not set"}</span></div><div className="mt-5 grid gap-3">{(p.consultancy_plan_actions as unknown as Array<{id:string,title:string,status:string,progress_percent:number,priority:string}>??[]).map(a=><div key={a.id} className="rounded-xl bg-slate-900/50 p-4"><div className="flex justify-between gap-2"><strong className="text-sm">{a.title}</strong><span className="text-xs text-slate-400">{a.priority}</span></div><form action={updateAction} className="mt-3 flex flex-wrap items-center gap-3"><input type="hidden" name="action_id" value={a.id}/><select name="status" defaultValue={a.status} className="rounded-lg border border-slate-600 bg-slate-950/40 p-2 text-sm text-white"><option value="not_started">Not started</option><option value="in_progress">In progress</option><option value="blocked">Blocked</option><option value="completed">Completed</option></select><label className="text-xs">Progress % <input type="number" min="0" max="100" name="progress" defaultValue={a.progress_percent} className="ml-1 w-20 rounded border border-slate-600 bg-slate-950/40 p-2 text-white"/></label><button className="rounded bg-cyan-600 px-3 py-2 text-xs font-semibold text-white">Update</button></form></div>)}</div></article>)}</div>}
  </section></main>;
}

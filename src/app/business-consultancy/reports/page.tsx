import { createAdminClient } from "@/lib/supabase/admin";
import { requirePortalOwner } from "@/lib/auth/owner";
import Link from "next/link";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

async function generateReport(formData:FormData){
  "use server";
  const {user}=await requirePortalOwner("business-consultancy-report-create");
  const assessmentId=String(formData.get("assessment_id")??"");
  const title=String(formData.get("title")??"Business Improvement Report").trim();
  if(!assessmentId||!title)return;
  const admin=createAdminClient();
  const {data:a,error}=await admin.from("consultancy_assessments").select("id,client_id,total_score,score_band,category_scores,completed_at").eq("id",assessmentId).single();
  if(error||!a)redirect("/business-consultancy/reports?error=assessment");
  const scores=a.category_scores as Record<string,number>;
  const findings=Object.entries(scores??{}).map(([category,score])=>({category,score,max_score:25,priority:score<=12?"high":score<=18?"medium":"low",finding:score<=12?"Priority improvement area":score<=18?"Needs strengthening":"Relative strength"})).sort((x,y)=>x.score-y.score);
  const recommendations=findings.filter(f=>f.priority!=="low").map(f=>({category:f.category,recommendation:"Agree specific improvement actions, assign an owner and due date, then review progress monthly.",priority:f.priority}));
  const summary=`Assessment score: ${a.total_score??"not scored"}/250 (${a.score_band??"not banded"}). The lowest-scoring categories are listed first for discussion and prioritisation. Validate these findings with the client before finalising recommendations.`;
  const {error:saveError}=await admin.from("consultancy_reports").insert({client_id:a.client_id,assessment_id:a.id,title,executive_summary:summary,findings,recommendations,status:"draft",created_by:user.id});
  if(saveError)redirect("/business-consultancy/reports?error=save");
  redirect("/business-consultancy/reports?created=1");
}

export default async function ReportsPage(){
  await requirePortalOwner("business-consultancy-reports");
  const admin=createAdminClient();
  const {data:assessments}=await admin.from("consultancy_assessments").select("id,total_score,score_band,created_at,consultancy_clients(business_name)").eq("status","completed").order("created_at",{ascending:false}).limit(100);
  const {data:reports,error}=await admin.from("consultancy_reports").select("id,title,status,executive_summary,findings,recommendations,created_at,consultancy_clients(business_name)").order("created_at",{ascending:false}).limit(50);
  return <main className="shell"><aside className="sidebar"><div className="brand"><div className="brand-mark">E</div><div><div className="brand-name">EKHAYA TECHNOLOGIES</div><div className="brand-sub">BUSINESS CONSULTANCY</div></div></div><div className="nav-label">Consultancy system</div><Link className="nav-item" href="/business-consultancy">Overview</Link><Link className="nav-item active" href="/business-consultancy/reports">Reports</Link></aside>
  <section className="main"><Link href="/business-consultancy" className="subheading">← Consultancy workspace</Link><header className="topbar" style={{marginTop:24}}><div><div className="eyebrow">Client deliverables</div><h1>Assessment Reports</h1><div className="subheading">Generate a draft improvement report from a completed assessment, ready for consultant review.</div></div></header>
  <section className="panel"><h2>Generate report draft</h2><p className="notice">This creates a draft summary and sorts category findings from lowest score to highest. A consultant must verify and tailor it before sharing with a client.</p><form action={generateReport} className="mt-4 grid gap-4 md:grid-cols-2"><label className="text-sm">Completed assessment<select required name="assessment_id" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"><option value="">Choose assessment</option>{(assessments??[]).map(a=><option key={a.id} value={a.id}>{(a.consultancy_clients as unknown as {business_name:string}|null)?.business_name} · {a.total_score}/250 · {a.score_band}</option>)}</select></label><label className="text-sm">Report title<input name="title" defaultValue="Business Health & Improvement Report" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"/></label><button className="rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950 md:col-span-2" type="submit">Create draft report</button></form></section>
  <div className="section-head"><h2>Saved reports</h2><span>Latest 50</span></div>{error?<p className="notice">Reports could not be loaded. Check migration and database access.</p>:<div className="grid grid-cols-1 gap-4">{(reports??[]).map(r=><article key={r.id} className="panel"><div className="flex justify-between gap-3"><div><h2 className="font-semibold">{r.title}</h2><p className="notice">{(r.consultancy_clients as unknown as {business_name:string}|null)?.business_name??"Client"} · {new Date(r.created_at).toLocaleDateString("en-ZA")}</p></div><span className="owner-chip">{r.status}</span></div><p className="mt-4 text-sm leading-6 text-slate-300">{r.executive_summary}</p><h3 className="mt-4 text-sm font-semibold">Priority findings</h3><div className="mt-2 flex flex-wrap gap-2">{(r.findings as Array<{category:string,score:number,priority:string}>??[]).slice(0,5).map(f=><span key={f.category} className="owner-chip">{f.category}: {f.score}/25</span>)}</div><p className="notice mt-4">{(r.recommendations as Array<{recommendation:string}>??[]).length} draft recommendations · Consultant review required</p></article>)}</div>}
  </section></main>;
}

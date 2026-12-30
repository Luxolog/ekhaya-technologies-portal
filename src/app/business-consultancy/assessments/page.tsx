import { createAdminClient } from "@/lib/supabase/admin";
import { requirePortalOwner } from "@/lib/auth/owner";
import Link from "next/link";

export const dynamic = "force-dynamic";

const categories = [
  { name: "Financial Management", questions: ["Do you maintain accurate records of income and expenses?","Do you prepare and review cash-flow forecasts?","Do you know your gross and net profit margins?","Are business and personal finances kept separate?","Do you review financial performance at least monthly?"] },
  { name: "Sales and Revenue", questions: ["Do you have clear monthly sales targets?","Do you track leads through to completed sales?","Do you understand which products or services are most profitable?","Do you have a repeat-customer strategy?","Do you review sales performance and adjust your approach?"] },
  { name: "Operations and Efficiency", questions: ["Are key operating processes documented?","Can you identify and reduce recurring delays or waste?","Are stock or service capacity levels monitored?","Are quality standards checked consistently?","Can the business operate when the owner is absent?"] },
  { name: "Marketing and Digital Presence", questions: ["Do you have a defined target market?","Is your brand and offer clear to prospective customers?","Does the business maintain an accurate online presence?","Do you measure results from marketing activities?","Do you have a consistent plan to attract new customers?"] },
  { name: "Customer Management", questions: ["Are customer enquiries answered promptly?","Do you record customer details and interactions appropriately?","Do you collect and act on customer feedback?","Is there a process for complaints and service recovery?","Do you actively encourage referrals and repeat business?"] },
  { name: "Staff and Management", questions: ["Are staff roles and responsibilities clear?","Do employees receive suitable training and support?","Are performance expectations communicated?","Are team meetings or check-ins held regularly?","Can key duties be delegated without confusion?"] },
  { name: "Technology and Business Systems", questions: ["Does the business use suitable tools to manage daily work?","Are records securely backed up and access controlled?","Do systems reduce manual duplication or errors?","Can you quickly retrieve key business information?","Are digital tools reviewed as the business grows?"] },
  { name: "Strategy and Growth", questions: ["Does the business have written goals for the next 12 months?","Are growth opportunities evaluated against available resources?","Is the business clear about its competitive advantage?","Are risks and dependencies considered before major decisions?","Is there a practical plan to grow sustainably?"] },
  { name: "Governance and Risk", questions: ["Are relevant registrations, licences and obligations up to date?","Are contracts and important business documents organised?","Are health, safety and operational risks considered?","Are access to money, stock and sensitive data controlled?","Is there a plan for disruptions or emergencies?"] },
  { name: "Performance Monitoring", questions: ["Does the business track a small set of meaningful KPIs?","Are targets compared with actual results?","Are problems assigned an owner and a deadline?","Are improvement actions reviewed consistently?","Does management use evidence when making decisions?"] },
];

async function saveAssessment(formData: FormData) {
  "use server";
  const { user } = await requirePortalOwner("business-consultancy-assessment-create");
  const clientId = String(formData.get("client_id") ?? "");
  const answers: Record<string, number> = {};
  for (let i=1;i<=50;i++) {
    const v = Number(formData.get("q"+i));
    if (v >= 1 && v <= 5) answers["q"+i] = v;
  }
  if (Object.keys(answers).length !== 50 || !clientId) return;
  const scores: Record<string,number> = {};
  categories.forEach((cat,index) => { scores[cat.name] = Array.from({length:5},(_,j)=>answers["q"+(index*5+j+1)]).reduce((a,b)=>a+b,0); });
  const total = Object.values(scores).reduce((a,b)=>a+b,0);
  const band = total < 100 ? "Critical improvement required" : total < 150 ? "Significant weaknesses" : total < 190 ? "Developing business systems" : total < 220 ? "Well-managed business" : "Strong business management";
  const admin=createAdminClient();
  await admin.from("consultancy_assessments").insert({client_id:clientId,status:"completed",answers,category_scores:scores,total_score:total,max_score:250,score_band:band,started_at:new Date().toISOString(),completed_at:new Date().toISOString(),created_by:user.id});
}

export default async function ConsultancyAssessmentsPage() {
  await requirePortalOwner("business-consultancy-assessments");
  const admin=createAdminClient();
  const {data:clients}=await admin.from("consultancy_clients").select("id,business_name").order("business_name");
  const {data:assessments}=await admin.from("consultancy_assessments").select("id,total_score,score_band,status,created_at,client_id,consultancy_clients(business_name)").order("created_at",{ascending:false}).limit(50);
  return <main className="shell"><aside className="sidebar"><div className="brand"><div className="brand-mark">E</div><div><div className="brand-name">EKHAYA TECHNOLOGIES</div><div className="brand-sub">BUSINESS CONSULTANCY</div></div></div><div className="nav-label">Consultancy system</div><Link className="nav-item" href="/business-consultancy">Overview</Link><Link className="nav-item" href="/business-consultancy/clients">Client businesses</Link><Link className="nav-item active" href="/business-consultancy/assessments">Assessments</Link></aside>
  <section className="main"><Link href="/business-consultancy" className="subheading">← Consultancy workspace</Link><header className="topbar" style={{marginTop:24}}><div><div className="eyebrow">Business diagnostic</div><h1>Business Health Assessment</h1><div className="subheading">50 questions across 10 operational categories. Score each statement from 1 to 5.</div></div><span className="owner-chip">50 items · 250 max</span></header>
  <div className="panel mb-6"><p className="notice">Scoring guide: 1 = Not in place · 2 = Rarely · 3 = Partially · 4 = Mostly · 5 = Consistently. This is an internal screening tool, not a validated industry benchmark. Complete all questions to save a score.</p></div>
  <form action={saveAssessment} className="panel"><label className="block text-sm font-semibold">Client business<select required name="client_id" className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950/40 p-3 text-white"><option value="">Choose client</option>{(clients??[]).map(c=><option key={c.id} value={c.id}>{c.business_name}</option>)}</select></label>
  {categories.map((cat,index)=><section key={cat.name} className="mt-8 border-t border-slate-700 pt-5"><h2 className="text-lg font-semibold">{index+1}. {cat.name}</h2>{cat.questions.map((q,j)=>{const n=index*5+j+1;return <div key={n} className="mt-4 rounded-xl bg-slate-900/50 p-4"><p className="text-sm">{n}. {q}</p><div className="mt-3 flex flex-wrap gap-3">{[1,2,3,4,5].map(v=><label key={v} className="flex items-center gap-2 text-xs"><input required type="radio" name={"q"+n} value={v}/>{v}</label>)}</div></div>})}</section>)}
  <button type="submit" className="mt-8 rounded-lg bg-cyan-500 px-5 py-3 font-semibold text-slate-950">Save completed assessment</button></form>
  <div className="section-head"><h2>Recent assessments</h2><span>Latest 50</span></div><div className="grid grid-cols-1 gap-3">{(assessments??[]).map(a=><article key={a.id} className="panel"><h3>{(a.consultancy_clients as unknown as {business_name:string}|null)?.business_name??"Client"}</h3><p className="notice">{a.total_score??"—"}/250 · {a.score_band??a.status} · {new Date(a.created_at).toLocaleDateString("en-ZA")}</p></article>)}</div>
  </section></main>;
}

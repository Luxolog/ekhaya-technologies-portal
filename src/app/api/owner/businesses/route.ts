import { NextResponse } from "next/server";
import { requirePortalOwner } from "@/lib/auth/owner";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  await requirePortalOwner("businesses.registry.read");
  const db = createAdminClient();
  const [businesses, templates, modules] = await Promise.all([
    db.schema("owner_portal").from("businesses").select("id,business_name,industry,status,country_code,created_at").order("created_at",{ascending:false}).limit(100),
    db.schema("owner_portal").from("industry_templates").select("id,template_key,name,description,industry,default_modules").eq("status","active").order("name"),
    db.schema("owner_portal").from("module_catalog").select("id,module_key,name,description,category,owning_product_key,status").neq("status","deprecated").order("category").order("name"),
  ]);
  if (businesses.error || templates.error || modules.error) {
    return NextResponse.json({ error: "Business registry is not available. Confirm the owner_portal registry migration has been applied in the approved environment." }, { status: 503 });
  }
  return NextResponse.json({ businesses: businesses.data, templates: templates.data, modules: modules.data, generatedAt: new Date().toISOString() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const { user } = await requirePortalOwner("businesses.registry.create");
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Business details are required." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const businessName = typeof input.businessName === "string" ? input.businessName.trim() : "";
  const templateKey = typeof input.templateKey === "string" ? input.templateKey.trim() : "";
  if (businessName.length < 2 || businessName.length > 140 || !templateKey) {
    return NextResponse.json({ error: "Provide a valid business name, industry and template." }, { status: 400 });
  }
  const db = createAdminClient();
  const { data: template, error: templateError } = await db.schema("owner_portal").from("industry_templates").select("id,industry,default_modules").eq("template_key",templateKey).eq("status","active").maybeSingle();
  if (templateError || !template) return NextResponse.json({ error: "The selected industry template is unavailable." }, { status: 400 });

  const { data: business, error } = await db.schema("owner_portal").from("businesses").insert({
    business_name: businessName, industry: template.industry, template_id: template.id, created_by: user.id,
  }).select("id,business_name,industry,status,created_at").single();
  if (error || !business) return NextResponse.json({ error: "Business could not be created." }, { status: 500 });

  const workspaceKey = `ws_${business.id.replaceAll("-","").slice(0,20)}`;
  const { data: workspace, error: workspaceError } = await db.schema("owner_portal").from("business_workspaces").insert({
    business_id: business.id, workspace_key: workspaceKey, display_name: businessName,
  }).select("id").single();
  if (workspaceError || !workspace) {
    await db.schema("owner_portal").from("businesses").delete().eq("id",business.id);
    return NextResponse.json({ error: "Workspace creation failed; the business record was rolled back." }, { status: 500 });
  }

  const expectedModules = template.default_modules ?? [];
  const { data: moduleRows, error: moduleLookupError } = await db.schema("owner_portal").from("module_catalog").select("id,module_key").in("module_key",expectedModules);
  if (moduleLookupError || !moduleRows || moduleRows.length !== expectedModules.length) {
    await db.schema("owner_portal").from("businesses").delete().eq("id",business.id);
    return NextResponse.json({ error: "One or more template modules are unavailable; the business and workspace were rolled back." }, { status: 500 });
  }
  if (moduleRows.length) {
    const { error: moduleError } = await db.schema("owner_portal").from("workspace_modules").insert(moduleRows.map((module) => ({ workspace_id: workspace.id, module_id: module.id })));
    if (moduleError) {
      await db.schema("owner_portal").from("businesses").delete().eq("id",business.id);
      return NextResponse.json({ error: "Default modules could not be activated; the business and workspace were rolled back." }, { status: 500 });
    }
  }
  const { error: memberError } = await db.schema("owner_portal").from("workspace_members").insert({ workspace_id: workspace.id, user_id: user.id, role: "owner", status: "active" });
  if (memberError) {
    await db.schema("owner_portal").from("businesses").delete().eq("id",business.id);
    return NextResponse.json({ error: "Workspace owner assignment failed; the business and workspace were rolled back." }, { status: 500 });
  }

  const { error: activateError } = await db.schema("owner_portal").from("business_workspaces").update({ status: "active" }).eq("id",workspace.id);
  if (activateError) {
    await db.schema("owner_portal").from("businesses").delete().eq("id",business.id);
    return NextResponse.json({ error: "Workspace activation failed; the business and workspace were rolled back." }, { status: 500 });
  }

  const { error: auditError } = await db.from("portal_audit_events").insert({ actor_user_id: user.id, action: "business.registry.created", target_type: "business", target_ref: business.id, outcome: "success", metadata: { template_key: templateKey, workspace_id: workspace.id } });
  if (auditError) {
    await db.schema("owner_portal").from("businesses").delete().eq("id",business.id);
    return NextResponse.json({ error: "The audit record could not be written; the business and workspace were rolled back." }, { status: 500 });
  }
  return NextResponse.json({ business, workspaceId: workspace.id }, { status: 201, headers: { "Cache-Control": "no-store" } });
}

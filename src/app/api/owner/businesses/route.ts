import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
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
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Business details are required." }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const businessName = typeof input.businessName === "string" ? input.businessName.trim() : "";
  const templateKey = typeof input.templateKey === "string" ? input.templateKey.trim() : "";

  if (businessName.length < 2 || businessName.length > 140 || !templateKey) {
    return NextResponse.json({ error: "Provide a valid business name and industry template." }, { status: 400 });
  }

  const db = createAdminClient();
  const { data, error } = await db.rpc("register_business_workspace", {
    p_business_name: businessName,
    p_template_key: templateKey,
    p_actor_user_id: user.id,
    p_request_id: randomUUID(),
  });

  if (error || !data) {
    // SQLSTATE 22023 is used by the RPC for invalid input or an unavailable template.
    const status = error?.code === "22023" ? 400 : error?.code === "42501" ? 403 : 500;
    return NextResponse.json(
      { error: status === 400 ? "The business details or selected template are invalid." : "Business registration failed. No partial workspace was retained." },
      { status },
    );
  }

  return NextResponse.json(data, { status: 201, headers: { "Cache-Control": "no-store" } });
}

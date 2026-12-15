import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requirePortalOwner } from "@/lib/auth/owner";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type Input = Record<string, unknown>;

export async function POST(request: Request, { params }: { params: Promise<{ workspaceId: string }> }) {
  const { user } = await requirePortalOwner("businesses.workspace.manage");
  const { workspaceId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(workspaceId)) {
    return NextResponse.json({ error: "Invalid workspace identifier." }, { status: 400 });
  }

  let input: Input;
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "A workspace action is required." }, { status: 400 });
    }
    input = body as Input;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const db = createAdminClient();
  const common = { p_workspace_id: workspaceId, p_actor_user_id: user.id, p_request_id: randomUUID() };
  let rpcName: string;
  let args: Record<string, unknown>;

  switch (input.action) {
    case "set_module":
      if (typeof input.moduleKey !== "string" || typeof input.enabled !== "boolean") {
        return NextResponse.json({ error: "A module key and enabled state are required." }, { status: 400 });
      }
      rpcName = "set_workspace_module_enabled";
      args = { ...common, p_module_key: input.moduleKey, p_enabled: input.enabled };
      break;
    case "set_member":
      if (typeof input.email !== "string" || typeof input.role !== "string" || typeof input.status !== "string") {
        return NextResponse.json({ error: "Member email, role and status are required." }, { status: 400 });
      }
      rpcName = "set_workspace_member";
      args = { ...common, p_email: input.email, p_role: input.role, p_status: input.status };
      break;
    case "register_product":
      if (typeof input.productKey !== "string") {
        return NextResponse.json({ error: "A product key is required." }, { status: 400 });
      }
      rpcName = "register_workspace_product_mapping";
      args = {
        ...common,
        p_product_key: input.productKey,
        p_external_tenant_ref: typeof input.externalTenantRef === "string" ? input.externalTenantRef : null,
        p_external_workspace_ref: typeof input.externalWorkspaceRef === "string" ? input.externalWorkspaceRef : null,
      };
      break;
    default:
      return NextResponse.json({ error: "Unsupported workspace action." }, { status: 400 });
  }

  const { data, error } = await db.rpc(rpcName, args);
  if (error || !data) {
    const status = error?.code === "22023" ? 400 : error?.code === "42501" ? 403 : error?.code === "P0002" ? 404 : 409;
    return NextResponse.json({ error: "Workspace action could not be completed. No partial change was retained." }, { status });
  }
  return NextResponse.json({ result: data }, { status: 200, headers: { "Cache-Control": "no-store" } });
}

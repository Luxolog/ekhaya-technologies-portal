import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [migration, route, detail] = await Promise.all([
  readFile("supabase/migrations/0010_workspace_management_rpcs.sql", "utf8"),
  readFile("src/app/api/owner/workspaces/[workspaceId]/route.ts", "utf8"),
  readFile("src/app/businesses/[businessId]/page.tsx", "utf8"),
]);

for (const fn of ["set_workspace_module_enabled", "set_workspace_member", "register_workspace_product_mapping"]) {
  assert.match(migration, new RegExp("create or replace function owner_portal\\." + fn));
  assert.match(migration, new RegExp("create or replace function public\\." + fn));
  assert.match(migration, new RegExp("revoke all on function[\\s\\S]*public\\." + fn));
}
assert.ok((migration.match(/pp\\.role\\s*=\\s*'owner'/g) ?? []).length >= 3);
assert.ok((migration.match(/pp\\.status\\s*=\\s*'active'/g) ?? []).length >= 3);
assert.match(migration, /security definer set search_path = ''/i);
assert.match(migration, /grant execute[\\s\\S]*to service_role/i);
assert.match(migration, /workspace\.module\./);
assert.match(migration, /workspace\.member\.upserted/);
assert.match(migration, /workspace\.product_mapping\.registered/);
assert.match(migration, /p_role is null/);
assert.match(migration, /p_status is null/);
assert.match(route, /requirePortalOwner\("businesses\.workspace\.manage"\)/);
assert.match(route, /set_workspace_module_enabled/);
assert.match(route, /set_workspace_member/);
assert.match(route, /register_workspace_product_mapping/);
assert.match(route, /randomUUID\(\)/);
assert.match(route, /Unsupported workspace action/);
assert.match(detail, /workspace_modules/);
assert.match(detail, /workspace_members/);
assert.match(detail, /application_mappings/);

console.log("Workspace management security regression checks passed.");

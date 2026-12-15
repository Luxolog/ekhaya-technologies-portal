import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const [page, form, route, auth, login, middleware, migration, publicRpc, workspacePage] = await Promise.all([
  readFile("src/app/businesses/page.tsx", "utf8"),
  readFile("src/app/businesses/business-create-form.tsx", "utf8"),
  readFile("src/app/api/owner/businesses/route.ts", "utf8"),
  readFile("src/lib/auth/owner.ts", "utf8"),
  readFile("src/app/login/login-form.tsx", "utf8"),
  readFile("src/middleware.ts", "utf8"),
  readFile("supabase/migrations/0008_atomic_business_workspace_provisioning.sql", "utf8"),
  readFile("supabase/migrations/0009_public_business_provisioning_rpc.sql", "utf8"),\n  readFile("src/app/businesses/[businessId]/page.tsx", "utf8"),
]);

// Owner access is enforced at both page and API boundaries.
assert.match(page, /requirePortalOwner\(/);
assert.match(route, /requirePortalOwner\("businesses\.registry\.read"\)/);
assert.match(route, /requirePortalOwner\("businesses\.registry\.create"\)/);
assert.match(auth, /supabase\.auth\.getUser\(\)/);
assert.match(auth, /profile\?\.role !== "owner"/);
assert.match(auth, /profile\.status !== "active"/);
assert.match(login, /signInWithPassword/);
assert.match(middleware, /supabase\.auth\.getUser\(\)/);

// Onboarding form posts only validated business identity and template selection,
// handles server errors, prevents repeat submissions, and refreshes the registry.
assert.match(form, /fetch\("\/api\/owner\/businesses"/);
assert.match(form, /JSON\.stringify\(\{ businessName, templateKey \}\)/);
assert.match(form, /if \(saving\) return/);
assert.match(form, /router\.refresh\(\)/);
assert.match(form, /role="status"/);
assert.match(page, /Registered businesses/);
assert.match(page, /Industry templates/);
assert.match(page, /Available modules/);

// API validates input and delegates all writes to the atomic RPC.
assert.match(route, /request\.json\(\)/);
assert.match(route, /Invalid JSON body/);
assert.match(route, /businessName\.length < 2/);
assert.match(route, /businessName\.length > 140/);
assert.match(route, /db\.rpc\("register_business_workspace"/);
assert.doesNotMatch(route, /\.from\("businesses"\)\.insert/);
assert.match(route, /status: 201/);
assert.match(route, /status === 400 \? 400 : error\?\.code === "42501" \? 403 : 500/);

// RPC independently checks owner authority and atomically provisions the tenant.
assert.match(migration, /pp\.role = 'owner'/);
assert.match(migration, /pp\.status = 'active'/);
assert.match(migration, /insert into owner_portal\.businesses/i);
assert.match(migration, /insert into owner_portal\.business_workspaces/i);
assert.match(migration, /insert into owner_portal\.workspace_modules/i);
assert.match(migration, /insert into owner_portal\.workspace_members/i);
assert.match(migration, /'business\.registry\.created'/);
assert.match(migration, /'workspaceKey', v_workspace_key/);
assert.match(publicRpc, /security definer\s+set search_path = ''/i);
assert.match(publicRpc, /grant execute[\s\S]*to service_role/i);

assert.match(page, /href={`\\/businesses\\/\\$\\{b\\.id\\}`}/);\nassert.match(workspacePage, /requirePortalOwner\\("businesses\\.workspace\\.read"\\)/);\nassert.match(workspacePage, /business_workspaces/);\nassert.match(workspacePage, /workspace_modules/);\nassert.match(workspacePage, /workspace_members/);\nassert.match(workspacePage, /application_mappings/);\nassert.match(workspacePage, /read-only/);\n\nconsole.log("Business onboarding regression checks passed.");

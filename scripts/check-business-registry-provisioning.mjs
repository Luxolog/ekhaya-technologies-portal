import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const route = await readFile("src/app/api/owner/businesses/route.ts", "utf8");
const provisioning = await readFile("supabase/migrations/0008_atomic_business_workspace_provisioning.sql", "utf8");
const publicRpc = await readFile("supabase/migrations/0009_public_business_provisioning_rpc.sql", "utf8");
const registry = await readFile("supabase/migrations/0007_ekhaya_businesses_registry.sql", "utf8");
const integration = await readFile("supabase/tests/business_registry_provisioning.integration.sql", "utf8");

assert.match(route, /requirePortalOwner\("businesses\.registry\.create"\)/);
assert.match(route, /db\.rpc\("register_business_workspace"/);
assert.doesNotMatch(route, /\.from\(["']businesses["']\)\.insert/);
assert.doesNotMatch(route, /\.from\(["']business_workspaces["']\)\.insert/);
assert.doesNotMatch(route, /\.from\(["']workspace_modules["']\)\.insert/);
assert.doesNotMatch(route, /\.from\(["']workspace_members["']\)\.insert/);

assert.match(provisioning, /security definer\s+set search_path = ''/i);
assert.match(provisioning, /pp\.role = 'owner'/);
assert.match(provisioning, /pp\.status = 'active'/);
assert.match(provisioning, /raise exception 'One or more default template modules are unavailable'/);
assert.match(provisioning, /insert into owner_portal\.portal_audit_events/i);
assert.match(provisioning, /revoke all on function owner_portal\.register_business_workspace[\s\S]*from public, anon, authenticated/i);
assert.match(provisioning, /grant execute on function owner_portal\.register_business_workspace[\s\S]*to service_role/i);
assert.match(provisioning, /set owning_product_key = 'ekhaya_hub'[\s\S]*where module_key = 'inventory'/i);

assert.match(publicRpc, /create or replace function public\.register_business_workspace/i);
assert.match(publicRpc, /revoke all on function public\.register_business_workspace[\s\S]*from public, anon, authenticated/i);
assert.match(publicRpc, /grant execute on function public\.register_business_workspace[\s\S]*to service_role/i);
assert.match(registry, /create table if not exists owner_portal\.business_workspaces/i);

assert.match(integration, /begin;[\s\S]*public\.register_business_workspace/i);
assert.match(integration, /role = 'owner' and status = 'active'/i);
assert.match(integration, /business row was not created active/i);
assert.match(integration, /workspace row was not created active/i);
assert.match(integration, /active owner membership missing/i);
assert.match(integration, /successful provisioning audit event missing/i);
assert.match(integration, /invalid template unexpectedly succeeded/i);
assert.match(integration, /unauthorised actor unexpectedly succeeded/i);
assert.match(integration, /rollback;\s*$/i);

console.log("Business registry provisioning regression checks passed.");

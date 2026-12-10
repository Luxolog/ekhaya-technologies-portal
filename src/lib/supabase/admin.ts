import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getRequiredEnv } from "@/lib/config";

export function createAdminClient() {
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Missing server-only Supabase secret key.");
  return createSupabaseClient(
    getRequiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    key,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}

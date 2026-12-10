import { createBrowserClient } from "@supabase/ssr";
import { getRequiredEnv, getSupabasePublishableKey } from "@/lib/config";

export function createClient() {
  return createBrowserClient(
    getRequiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    getSupabasePublishableKey(),
  );
}

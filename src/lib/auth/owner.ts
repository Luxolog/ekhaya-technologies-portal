import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Owner identity is stored in the portal's own profiles table.
 * Product roles must never be used as portal owner authorization.
 */
export async function requirePortalOwner() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("portal_profiles")
    .select("role, status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || profile?.role !== "owner" || profile.status !== "active") {
    redirect("/unauthorized");
  }

  return { user, profile };
}

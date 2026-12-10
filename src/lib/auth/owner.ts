import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Portal authorization is independent of Price Checker seller/partner roles.
 * Only owner_portal.portal_profiles can grant access to this application.
 */
export async function requirePortalOwner() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: profile, error } = await supabase
    .schema("owner_portal")
    .from("portal_profiles")
    .select("role, status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || profile?.role !== "owner" || profile.status !== "active") {
    redirect("/unauthorized");
  }

  return { user, profile };
}

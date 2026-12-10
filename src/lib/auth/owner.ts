import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Portal authorization is independent of Price Checker seller/partner roles.
 * The public view is security-invoker and the underlying owner_portal table
 * applies the caller's own-row RLS policy.
 */
export async function requirePortalOwner() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("portal_owner_profile")
    .select("role, status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || profile?.role !== "owner" || profile.status !== "active") {
    redirect("/unauthorized");
  }

  return { user, profile };
}

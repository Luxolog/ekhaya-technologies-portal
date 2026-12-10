import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Portal authorization is independent of Price Checker seller/partner roles.
 * The public view is security-invoker and the underlying owner_portal table
 * applies the caller's own-row RLS policy.
 */
export async function requirePortalOwner(page = "overview", targetRef?: string) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("portal_owner_profile")
    .select("role, status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || profile?.role !== "owner" || profile.status !== "active") {
    try {
      const admin = createAdminClient();
      await admin.from("portal_audit_events").insert({
        actor_user_id: user.id,
        action: "portal.access.denied",
        target_type: "page",
        target_ref: page,
        outcome: "denied",
        metadata: { reason: "missing_or_inactive_owner_profile" },
      });
    } catch {
      // Do not disclose internal audit failures to an unauthorized caller.
    }
    redirect("/unauthorized");
  }

  try {
    const admin = createAdminClient();
    await admin.from("portal_audit_events").insert({
      actor_user_id: user.id,
      action: "portal.page_accessed",
      target_type: "page",
      target_ref: targetRef ? `${page}:${targetRef}` : page,
      outcome: "success",
    });
  } catch {
    // Access remains owner-only; production setup must provide the server secret key for audit writes.
  }

  return { user, profile };
}

import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export type PartnerSummary = {
  programs: Array<{
    id: string;
    partner_name: string;
    partner_slug: string;
    referral_code: string;
    status: string;
    program_live_at: string | null;
    created_at: string;
    terminated_at: string | null;
  }>;
  programCount: number;
  activeProgramCount: number;
  referralCount: number;
  paidReferralCount: number;
  commissionEntryCount: number;
  statementCount: number;
  creditAllocationCount: number;
};

export async function getPartnerSummary(): Promise<PartnerSummary | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  try {
    const admin = createAdminClient();
    const [programsResult, activeProgramsResult, referralsResult, paidReferralsResult, commissionsResult, statementsResult, creditsResult] = await Promise.all([
      admin.from("partner_programs")
        .select("id,partner_name,partner_slug,referral_code,status,program_live_at,created_at,terminated_at", { count: "exact" })
        .order("created_at", { ascending: false })
        .limit(100),
      admin.from("partner_programs").select("id", { count: "exact", head: true }).eq("status", "active"),
      admin.from("partner_referrals").select("id", { count: "exact", head: true }),
      admin.from("partner_referrals").select("id", { count: "exact", head: true }).not("first_paid_at", "is", null),
      admin.from("partner_commission_ledger").select("id", { count: "exact", head: true }),
      admin.from("partner_monthly_statements").select("id", { count: "exact", head: true }),
      admin.from("search_credit_allocations").select("id", { count: "exact", head: true }),
    ]);

    if ([programsResult, activeProgramsResult, referralsResult, paidReferralsResult, commissionsResult, statementsResult, creditsResult].some(result => result.error)) return null;

    return {
      programs: programsResult.data ?? [],
      programCount: programsResult.count ?? 0,
      activeProgramCount: activeProgramsResult.count ?? 0,
      referralCount: referralsResult.count ?? 0,
      paidReferralCount: paidReferralsResult.count ?? 0,
      commissionEntryCount: commissionsResult.count ?? 0,
      statementCount: statementsResult.count ?? 0,
      creditAllocationCount: creditsResult.count ?? 0,
    };
  } catch {
    return null;
  }
}

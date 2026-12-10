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
    referrals: number;
    paidReferrals: number;
  }>;
  programCount: number;
  activeProgramCount: number;
  referralCount: number;
  paidReferralCount: number;
  commissionEntryCount: number;
  commissionRecorded: number;
  statementCount: number;
  creditsAllocated: number;
  creditsAvailable: number;
  creditsReserved: number;
  creditsConsumed: number;
};

export async function getPartnerSummary(): Promise<PartnerSummary | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  try {
    const admin = createAdminClient();
    const [programsResult, referralsResult, commissionsResult, statementsResult, creditsResult] = await Promise.all([
      admin.from("partner_programs")
        .select("id,partner_name,partner_slug,referral_code,status,program_live_at,created_at,terminated_at", { count: "exact" })
        .order("created_at", { ascending: false })
        .limit(100),
      admin.from("partner_referrals")
        .select("id,partner_id,registered_at,first_paid_at", { count: "exact" })
        .order("registered_at", { ascending: false })
        .limit(1000),
      admin.from("partner_commission_ledger")
        .select("commission_amount", { count: "exact" })
        .limit(1000),
      admin.from("partner_monthly_statements")
        .select("id", { count: "exact", head: true }),
      admin.from("search_credit_allocations")
        .select("credits_allocated,credits_available,credits_reserved,credits_consumed")
        .limit(1000),
    ]);

    if ([programsResult, referralsResult, commissionsResult, statementsResult, creditsResult].some(result => result.error)) return null;

    const referrals = referralsResult.data ?? [];
    const programs = (programsResult.data ?? []).map(program => {
      const matching = referrals.filter(referral => referral.partner_id === program.id);
      return {
        ...program,
        referrals: matching.length,
        paidReferrals: matching.filter(referral => Boolean(referral.first_paid_at)).length,
      };
    });
    const creditRows = creditsResult.data ?? [];
    return {
      programs,
      programCount: programsResult.count ?? programs.length,
      activeProgramCount: programs.filter(program => program.status === "active").length,
      referralCount: referralsResult.count ?? referrals.length,
      paidReferralCount: referrals.filter(referral => Boolean(referral.first_paid_at)).length,
      commissionEntryCount: commissionsResult.count ?? 0,
      commissionRecorded: (commissionsResult.data ?? []).reduce((sum, row) => sum + Number(row.commission_amount ?? 0), 0),
      statementCount: statementsResult.count ?? 0,
      creditsAllocated: creditRows.reduce((sum, row) => sum + Number(row.credits_allocated ?? 0), 0),
      creditsAvailable: creditRows.reduce((sum, row) => sum + Number(row.credits_available ?? 0), 0),
      creditsReserved: creditRows.reduce((sum, row) => sum + Number(row.credits_reserved ?? 0), 0),
      creditsConsumed: creditRows.reduce((sum, row) => sum + Number(row.credits_consumed ?? 0), 0),
    };
  } catch {
    return null;
  }
}

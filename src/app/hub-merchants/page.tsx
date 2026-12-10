import Link from "next/link";
import { requirePortalOwner } from "@/lib/auth/owner";
import { getHubMerchants } from "@/lib/dashboard";

type SearchParams = Promise<{ q?: string; status?: string; plan?: string; page?: string }>;

export default async function HubMerchantsPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePortalOwner();
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);\n  const data = await getHubMerchants({page,pageSize:25,q:params.q,status:params.status,plan:params.plan});
  const status = params.status ?? "";
  const plan = params.plan ?? "";
  const visible = data?.merchants ?? [];
  const pageCount = Math.max(1, Math.ceil((data?.totalCount ?? 0) / 25));
  const query = (nextPage: number) => {
    const search = new URLSearchParams();
    if (params.q) search.set("q", params.q);
    if (params.status) search.set("status", params.status);
    if (params.plan) search.set("plan", params.plan);
    search.set("page", String(nextPage));
    return `/hub-merchants?${search.toString()}`;
  };

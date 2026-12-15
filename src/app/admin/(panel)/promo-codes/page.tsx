import type { Metadata } from "next";
import { Suspense } from "react";
import { AlertTriangle, Plus } from "lucide-react";
import { PromoCodesTable } from "@/components/admin/promos/PromoCodesTable";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { ButtonLink } from "@/components/admin/ui/Button";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { TableSkeleton } from "@/components/admin/ui/Skeletons";
import { requireAdmin } from "@/lib/api/admin-auth";
import { AdminApiError, listAdminPromos, PROMO_SORTS, PROMO_STATUS_FILTERS } from "@/lib/api/admin-promos";
import type { AdminPromoList, AdminPromoQuery } from "@/types/admin-promo";

export const metadata: Metadata = {
  title: "Promo Codes",
};

const PER_PAGE = [10, 20, 50, 100];

export default function PromoCodesPage({ searchParams }: PageProps<"/admin/promo-codes">) {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Promo Codes"
        description="Codes customers enter at checkout for money off. Turn one off to stop it at once."
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Promo Codes" }]}
        actions={
          <ButtonLink href="/admin/promo-codes/new" icon={Plus}>
            Add Promo Code
          </ButtonLink>
        }
      />
      <AdminCard padded={false}>
        <Suspense fallback={<TableSkeleton />}>
          <PromoList searchParams={searchParams} />
        </Suspense>
      </AdminCard>
    </div>
  );
}

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const pick = (value: string, allowed: readonly string[]) => (allowed.includes(value) ? value : "");

async function PromoList({ searchParams }: { searchParams: PageProps<"/admin/promo-codes">["searchParams"] }) {
  const { token } = await requireAdmin("/admin/promo-codes");
  const params = await searchParams;
  const perPage = Number(one(params.per_page));
  const query: AdminPromoQuery = {
    q: one(params.q).trim().slice(0, 100),
    status: pick(one(params.status), PROMO_STATUS_FILTERS) as AdminPromoQuery["status"],
    sort: pick(one(params.sort), PROMO_SORTS),
    page: Math.max(1, Number(one(params.page)) || 1),
    perPage: PER_PAGE.includes(perPage) ? perPage : 20,
  };

  let list: AdminPromoList;
  try {
    list = await listAdminPromos(token, query);
  } catch (error) {
    console.error(error);
    return (
      <AdminEmptyState
        icon={AlertTriangle}
        title="Could not load promo codes"
        description={error instanceof AdminApiError ? error.message : "The server did not respond. Reload the page to try again."}
      />
    );
  }

  return <PromoCodesTable rows={list.data} meta={list.meta} status={query.status} filtered={Boolean(query.q)} />;
}

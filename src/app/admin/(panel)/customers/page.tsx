import type { Metadata } from "next";
import { Suspense } from "react";
import { AlertTriangle } from "lucide-react";
import { CustomersTable } from "@/components/admin/customers/CustomersTable";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { TableSkeleton } from "@/components/admin/ui/Skeletons";
import { requireAdmin } from "@/lib/api/admin-auth";
import { AdminApiError, CUSTOMER_STATUSES, listAdminCustomers } from "@/lib/api/admin-customers";
import type { AdminCustomerList, AdminCustomerQuery } from "@/types/admin-customer";

export const metadata: Metadata = {
  title: "Customers",
};

const PER_PAGE = [10, 20, 50, 100];
const PERIODS = ["today", "7d", "30d"];
const SORTS = ["joined", "-joined", "name", "-name", "orders", "-orders", "spent", "-spent"];

export default function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Customers"
        description="Store accounts, newest first. Open one to see their orders or block the account."
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Customers" }]}
      />
      <AdminCard padded={false}>
        <Suspense fallback={<TableSkeleton />}>
          <CustomerList searchParams={searchParams} />
        </Suspense>
      </AdminCard>
    </div>
  );
}

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const pick = (value: string, allowed: readonly string[]) => (allowed.includes(value) ? value : "");

async function CustomerList({ searchParams }: { searchParams: PageProps<"/admin/customers">["searchParams"] }) {
  const { token } = await requireAdmin("/admin/customers");
  const params = await searchParams;
  const perPage = Number(one(params.per_page));
  const query: AdminCustomerQuery = {
    q: one(params.q).trim().slice(0, 100),
    status: pick(one(params.status), CUSTOMER_STATUSES),
    period: pick(one(params.period), PERIODS),
    sort: pick(one(params.sort), SORTS),
    page: Math.max(1, Number(one(params.page)) || 1),
    perPage: PER_PAGE.includes(perPage) ? perPage : 20,
  };

  let list: AdminCustomerList;
  try {
    list = await listAdminCustomers(token, query);
  } catch (error) {
    console.error(error);
    return (
      <AdminEmptyState
        icon={AlertTriangle}
        title="Could not load customers"
        description={error instanceof AdminApiError ? error.message : "The server did not respond. Reload the page to try again."}
      />
    );
  }

  return <CustomersTable rows={list.data} meta={list.meta} status={query.status} filtered={Boolean(query.q || query.period)} />;
}

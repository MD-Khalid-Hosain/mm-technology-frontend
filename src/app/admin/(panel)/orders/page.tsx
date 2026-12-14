import type { Metadata } from "next";
import { Suspense } from "react";
import { AlertTriangle } from "lucide-react";
import { OrdersTable } from "@/components/admin/orders/OrdersTable";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { TableSkeleton } from "@/components/admin/ui/Skeletons";
import { requireAdmin } from "@/lib/api/admin-auth";
import { AdminApiError, listAdminOrders, ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/api/admin-orders";
import type { AdminOrderList, AdminOrderQuery } from "@/types/admin-order";

export const metadata: Metadata = {
  title: "Orders",
};

const PER_PAGE = [10, 20, 50, 100];
const PERIODS = ["today", "7d", "30d"];
const SORTS = ["placed", "-placed", "total", "-total"];

export default function OrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Orders"
        description="Orders placed in the store, newest first. Open one to confirm, ship or cancel it."
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Orders" }]}
      />
      <AdminCard padded={false}>
        <Suspense fallback={<TableSkeleton />}>
          <OrderList searchParams={searchParams} />
        </Suspense>
      </AdminCard>
    </div>
  );
}

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";
const pick = (value: string, allowed: readonly string[]) => (allowed.includes(value) ? value : "");

async function OrderList({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  const { token } = await requireAdmin("/admin/orders");
  const params = await searchParams;
  const perPage = Number(one(params.per_page));
  const query: AdminOrderQuery = {
    q: one(params.q).trim().slice(0, 100),
    status: pick(one(params.status), ORDER_STATUSES),
    paymentStatus: pick(one(params.payment_status), PAYMENT_STATUSES),
    period: pick(one(params.period), PERIODS),
    sort: pick(one(params.sort), SORTS),
    page: Math.max(1, Number(one(params.page)) || 1),
    perPage: PER_PAGE.includes(perPage) ? perPage : 20,
  };

  let list: AdminOrderList;
  try {
    list = await listAdminOrders(token, query);
  } catch (error) {
    console.error(error);
    return (
      <AdminEmptyState
        icon={AlertTriangle}
        title="Could not load orders"
        description={error instanceof AdminApiError ? error.message : "The server did not respond. Reload the page to try again."}
      />
    );
  }

  return (
    <OrdersTable
      rows={list.data}
      meta={list.meta}
      status={query.status}
      filtered={Boolean(query.q || query.paymentStatus || query.period)}
    />
  );
}

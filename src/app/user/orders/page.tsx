import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountCard, AccountCardSkeleton } from "@/components/account/AccountCard";
import { OrdersTable } from "@/components/account/OrdersTable";
import { getOrders, requireSession } from "@/lib/api/account";

export const metadata: Metadata = { title: "Order History" };

export default function OrdersPage() {
  return (
    <AccountCard title="Order History" titleAs="h1" bodyClassName="">
      <Suspense fallback={<AccountCardSkeleton className="h-40 rounded-none border-0 shadow-none" />}>
        <Orders />
      </Suspense>
    </AccountCard>
  );
}

async function Orders() {
  const { token, session } = await requireSession("/user/orders");
  const orders = await getOrders(token, session);
  return <OrdersTable orders={orders} emptyText="You haven't placed any orders yet." />;
}

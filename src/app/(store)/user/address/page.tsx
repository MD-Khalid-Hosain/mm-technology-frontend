import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountCard, AccountCardSkeleton } from "@/components/account/AccountCard";
import { AddressForm } from "@/components/account/AccountForms";
import { getAccountOverview, requireSession } from "@/lib/api/account";

export const metadata: Metadata = { title: "Delivery Address" };

export default function AddressPage() {
  return (
    <AccountCard title="Delivery Address" titleAs="h1">
      <p className="-mt-1 mb-5 text-sm text-muted">We deliver your orders to this address. You can change it at checkout too.</p>
      <Suspense fallback={<AccountCardSkeleton className="h-[300px] border-0 shadow-none" />}>
        <Address />
      </Suspense>
    </AccountCard>
  );
}

async function Address() {
  const { token, session } = await requireSession("/user/address");
  const overview = await getAccountOverview(token, session);
  return <AddressForm address={overview.address} customer={session.customer} />;
}

import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { CheckCircle2, MapPin, Pencil, Phone, Plus } from "lucide-react";
import { AccountCard, AccountCardSkeleton } from "@/components/account/AccountCard";
import { OrdersTable } from "@/components/account/OrdersTable";
import { initials } from "@/lib/account-nav";
import { getAccountOverview, requireSession } from "@/lib/api/account";
import type { AccountOverview } from "@/types/account";

export const metadata: Metadata = { title: "My Profile" };

const updatedMessages: Record<string, string> = {
  profile: "Your profile has been updated.",
  address: "Your delivery address has been saved.",
};

export default function ProfilePage({ searchParams }: PageProps<"/user/profile">) {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <Profile searchParams={searchParams} />
    </Suspense>
  );
}

async function Profile({ searchParams }: { searchParams: PageProps<"/user/profile">["searchParams"] }) {
  const { token, session } = await requireSession("/user/profile");
  const [overview, params] = await Promise.all([getAccountOverview(token, session), searchParams]);
  const updated = typeof params.updated === "string" ? updatedMessages[params.updated] : undefined;

  return (
    <div className="space-y-5">
      {updated && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-md border border-success/25 bg-success/5 px-4 py-3 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
          {updated}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <ProfileCard overview={overview} />
        <AddressCard overview={overview} />
      </div>

      <AccountCard
        title="Recent Orders"
        bodyClassName=""
        action={
          overview.recentOrders.length > 0 ? (
            <Link href="/user/orders" className="text-sm font-semibold text-primary hover:underline">
              View all
            </Link>
          ) : undefined
        }
      >
        <OrdersTable orders={overview.recentOrders} />
      </AccountCard>
    </div>
  );
}

function ProfileCard({ overview }: { overview: AccountOverview }) {
  const { customer, rewardPoints } = overview;
  return (
    <AccountCard className="h-full" bodyClassName="flex h-full flex-col gap-5 p-5 sm:flex-row sm:items-start sm:gap-7 sm:p-6">
      <div className="flex shrink-0 flex-col items-center text-center">
        <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-navy text-xl font-bold text-white ring-4 ring-background">
          {initials(customer.name)}
        </span>
        <Link
          href="/user/reward-points"
          className="mt-2.5 text-[13px] text-muted hover:text-primary"
        >
          Points: <strong className="text-foreground">{rewardPoints}</strong>
        </Link>
        <Link
          href="/user/profile/edit"
          className="mt-3 flex h-9 items-center gap-1.5 rounded-md bg-navy px-4 text-[13px] font-semibold text-white transition-colors hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Pencil className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
          Edit Profile
        </Link>
      </div>

      <div className="min-w-0 flex-1 text-center sm:text-left">
        <h1 className="break-words text-xl font-bold tracking-tight text-foreground">{customer.name}</h1>
        <dl className="mt-4 space-y-3.5">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Phone</dt>
            <dd className="mt-0.5 text-[15px] text-foreground">{customer.phone ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Email</dt>
            <dd className="mt-0.5 break-all text-[15px] text-foreground">{customer.email ?? "—"}</dd>
          </div>
        </dl>
      </div>
    </AccountCard>
  );
}

function AddressCard({ overview }: { overview: AccountOverview }) {
  const { address } = overview;
  return (
    <AccountCard
      title="Delivery Address"
      className="flex h-full flex-col"
      bodyClassName="flex flex-1 items-center justify-center p-5 sm:p-6"
      action={
        address ? (
          <Link href="/user/address" className="flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
            <Pencil className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
            Edit
          </Link>
        ) : undefined
      }
    >
      {address ? (
        <address className="w-full text-sm not-italic leading-relaxed text-foreground">
          <p className="font-semibold">{address.name}</p>
          <p className="mt-1 flex items-center gap-2 text-muted">
            <Phone className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} aria-hidden />
            {address.phone}
          </p>
          <p className="mt-1 flex items-start gap-2 text-muted">
            <MapPin className="mt-1 h-3.5 w-3.5 shrink-0" strokeWidth={2.25} aria-hidden />
            <span>
              {address.address}, {address.area}, {address.district}
            </span>
          </p>
        </address>
      ) : (
        <Link
          href="/user/address"
          className="group flex w-full max-w-xs flex-col items-center justify-center gap-2.5 rounded-lg border-2 border-dashed border-border px-6 py-8 text-muted transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-background transition-colors group-hover:bg-primary group-hover:text-white">
            <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden />
          </span>
          <span className="text-[15px] font-medium">Add Delivery Address</span>
        </Link>
      )}
    </AccountCard>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <AccountCardSkeleton className="h-[230px]" />
        <AccountCardSkeleton className="h-[230px]" />
      </div>
      <AccountCardSkeleton className="h-[180px]" />
    </div>
  );
}

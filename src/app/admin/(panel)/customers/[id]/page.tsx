import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowRight, Gift, Mail, MapPin, Phone, ShoppingBag } from "lucide-react";
import { AccountStatusForm } from "@/components/admin/customers/CustomerControls";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { CustomerStatusBadge, OrderStatusBadge, PaymentStatusBadge } from "@/components/admin/ui/Badge";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { FormSkeleton } from "@/components/admin/ui/Skeletons";
import { cx } from "@/components/admin/ui/cx";
import { requireAdmin } from "@/lib/api/admin-auth";
import { AdminApiError, getAdminCustomer } from "@/lib/api/admin-customers";
import { formatBdt } from "@/lib/format";
import type { AdminCustomer } from "@/types/admin-customer";

export const metadata: Metadata = {
  title: "Customer",
};

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });
const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Dhaka",
});
const day = (iso: string) => dateFormat.format(new Date(iso));
const when = (iso: string) => dateTime.format(new Date(iso));

export default function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  return (
    <div className="mx-auto max-w-7xl">
      <Suspense fallback={<FormSkeleton />}>
        <CustomerView params={params} />
      </Suspense>
    </div>
  );
}

async function CustomerView({ params }: { params: PageProps<"/admin/customers/[id]">["params"] }) {
  const id = decodeURIComponent((await params).id);
  const { token } = await requireAdmin(`/admin/customers/${encodeURIComponent(id)}`);
  const breadcrumbs = [{ label: "Dashboard", href: "/admin" }, { label: "Customers", href: "/admin/customers" }];

  let customer: AdminCustomer | null;
  try {
    customer = await getAdminCustomer(token, id);
  } catch (error) {
    console.error(error);
    return (
      <>
        <PageHeader title="Customer" breadcrumbs={[...breadcrumbs, { label: "Customer" }]} />
        <AdminCard>
          <AdminEmptyState
            icon={AlertTriangle}
            title="Could not load this customer"
            description={error instanceof AdminApiError ? error.message : "The server did not respond. Reload the page to try again."}
          />
        </AdminCard>
      </>
    );
  }
  if (!customer) {
    notFound();
  }

  return (
    <>
      <PageHeader
        title={customer.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>Customer since {day(customer.joinedAt)}</span>
            <CustomerStatusBadge status={customer.status} />
          </span>
        }
        breadcrumbs={[...breadcrumbs, { label: customer.name }]}
      />
      {/* Phones: one column ordered stats → contact → orders → account status → reward points
          (the columns use display: contents there, so each card's order-* applies). */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="contents lg:block lg:space-y-5">
          <Stats customer={customer} />
          <OrdersCard customer={customer} />
          <RewardsCard customer={customer} />
        </div>
        <div className="contents lg:block lg:space-y-5">
          <AdminCard title="Contact" className="order-2 lg:order-none">
            <Contact customer={customer} />
          </AdminCard>
          <AdminCard title="Account status" className="order-4 lg:order-none">
            <AccountStatusForm key={customer.status} customer={customer} />
          </AdminCard>
        </div>
      </div>
    </>
  );
}

function Stats({ customer }: { customer: AdminCustomer }) {
  const { stats } = customer;
  const tiles = [
    { label: "Orders", value: String(stats.orderCount), hint: stats.lastOrderAt ? `Last on ${day(stats.lastOrderAt)}` : "None yet" },
    { label: "Spent", value: formatBdt(stats.totalSpent), hint: "Cancelled orders not counted" },
    { label: "Average order", value: formatBdt(stats.averageOrder), hint: "Per order not cancelled" },
    { label: "Reward points", value: customer.rewardPoints.toLocaleString("en-US"), hint: "Current balance" },
  ];
  return (
    <dl className="order-1 grid grid-cols-2 gap-3 lg:order-none xl:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.label} className="rounded-lg border border-border bg-white px-4 py-3.5 shadow-sm">
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{tile.label}</dt>
          <dd className="mt-1 text-xl font-bold tabular-nums text-navy">{tile.value}</dd>
          <dd className="mt-0.5 text-xs text-muted">{tile.hint}</dd>
        </div>
      ))}
    </dl>
  );
}

function OrdersCard({ customer }: { customer: AdminCustomer }) {
  const { recentOrders, stats, phone } = customer;
  const more = stats.orderCount > recentOrders.length;
  return (
    <AdminCard
      title="Orders"
      description={
        stats.orderCount
          ? more
            ? `The latest ${recentOrders.length} of ${stats.orderCount}.`
            : `${stats.orderCount} order${stats.orderCount === 1 ? "" : "s"}, newest first.`
          : undefined
      }
      actions={
        phone && stats.orderCount ? (
          <Link
            href={`/admin/orders?q=${encodeURIComponent(phone)}`}
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {more ? "See all orders" : "Open in Orders"}
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden />
          </Link>
        ) : null
      }
      padded={false}
      className="order-3 lg:order-none"
    >
      {recentOrders.length ? (
        <ul className="divide-y divide-border">
          {recentOrders.map((order) => (
            <li key={order.number} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
              <div className="min-w-32 flex-1">
                <Link
                  href={`/admin/orders/${encodeURIComponent(order.number)}`}
                  className="font-semibold text-foreground hover:text-primary hover:underline"
                >
                  {order.number}
                </Link>
                <p className="mt-0.5 text-xs text-muted">
                  {when(order.placedAt)} · {order.itemCount} item{order.itemCount === 1 ? "" : "s"}
                </p>
              </div>
              <span className="w-24 text-right text-sm font-semibold tabular-nums">{formatBdt(order.total)}</span>
              <span className="flex w-full flex-wrap gap-1.5 sm:w-52 sm:justify-end">
                <PaymentStatusBadge status={order.paymentStatus} />
                <OrderStatusBadge status={order.status} />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <AdminEmptyState icon={ShoppingBag} title="No orders yet" description="Orders this customer places appear here." />
      )}
    </AdminCard>
  );
}

function RewardsCard({ customer }: { customer: AdminCustomer }) {
  const { rewardHistory } = customer;
  return (
    <AdminCard
      title="Reward points"
      description={`Balance: ${customer.rewardPoints.toLocaleString("en-US")} points.`}
      padded={false}
      className="order-5 lg:order-none"
    >
      {rewardHistory.length ? (
        <ul className="divide-y divide-border">
          {rewardHistory.map((entry) => (
            <li key={entry.id} className="flex items-center gap-3 px-4 py-3 text-sm sm:px-5">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{entry.reason}</p>
                <p className="mt-0.5 text-xs text-muted">{when(entry.createdAt)}</p>
              </div>
              <span className={cx("whitespace-nowrap font-semibold tabular-nums", entry.points < 0 ? "text-danger" : "text-success")}>
                {entry.points > 0 ? "+" : "−"}
                {Math.abs(entry.points).toLocaleString("en-US")}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <AdminEmptyState icon={Gift} title="No reward points yet" description="Points earned and used show here." />
      )}
    </AdminCard>
  );
}

function Contact({ customer }: { customer: AdminCustomer }) {
  const { address } = customer;
  return (
    <div className="space-y-4 text-sm">
      <div className="space-y-1.5">
        {customer.phone ? (
          <a href={`tel:${customer.phone}`} className="flex items-center gap-2 text-primary hover:underline">
            <Phone className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} aria-hidden />
            {customer.phone}
          </a>
        ) : (
          <p className="text-muted">No mobile number</p>
        )}
        {customer.email ? (
          <a href={`mailto:${customer.email}`} className="flex items-center gap-2 break-all text-primary hover:underline">
            <Mail className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} aria-hidden />
            {customer.email}
          </a>
        ) : (
          <p className="text-muted">No email address</p>
        )}
      </div>
      <div className="border-t border-border pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Saved address</p>
        {address ? (
          <p className="mt-1.5 flex gap-2 text-foreground/85">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" strokeWidth={2.25} aria-hidden />
            <span>
              <span className="font-medium text-foreground">{address.name}</span>, {address.phone}
              <br />
              {address.address}, {address.area}, {address.district}
            </span>
          </p>
        ) : (
          <p className="mt-1.5 text-muted">No saved address.</p>
        )}
      </div>
    </div>
  );
}

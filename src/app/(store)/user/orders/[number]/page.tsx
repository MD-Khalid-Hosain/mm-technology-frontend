import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";
import { AccountCard, AccountCardSkeleton } from "@/components/account/AccountCard";
import { OrderBreakdown } from "@/components/account/OrderBreakdown";
import { OrderStatusPill } from "@/components/account/OrdersTable";
import { requireSession } from "@/lib/api/account";
import { getOrderDetail } from "@/lib/api/cart";

export async function generateMetadata({ params }: PageProps<"/user/orders/[number]">): Promise<Metadata> {
  const { number } = await params;
  return { title: `Order #${decodeURIComponent(number)}` };
}

const placed = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Dhaka",
});

export default function AccountOrderPage({ params }: PageProps<"/user/orders/[number]">) {
  return (
    <Suspense fallback={<AccountCardSkeleton className="h-96" />}>
      <AccountOrder params={params} />
    </Suspense>
  );
}

async function AccountOrder({ params }: { params: PageProps<"/user/orders/[number]">["params"] }) {
  const number = decodeURIComponent((await params).number);
  const { token, session } = await requireSession(`/user/orders/${encodeURIComponent(number)}`);
  const order = await getOrderDetail(token, session, number);
  if (!order) {
    notFound();
  }
  const invoiceHref = `/user/orders/${encodeURIComponent(order.number)}/invoice`;

  return (
    <AccountCard
      title={`Order #${order.number}`}
      titleAs="h1"
      bodyClassName=""
      action={
        <Link
          href={invoiceHref}
          target="_blank"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-primary px-3 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
        >
          <FileText className="h-4 w-4" strokeWidth={2.25} aria-hidden />
          Invoice
        </Link>
      }
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-6 py-4 text-sm">
        <span className="text-muted">Placed {placed.format(new Date(order.placedAt))}</span>
        <OrderStatusPill status={order.status} />
      </div>
      <OrderBreakdown order={order} />
      <div className="flex flex-col gap-2.5 border-t border-border bg-background/50 px-6 py-5 sm:flex-row sm:justify-between">
        <Link
          href="/user/orders"
          className="flex h-11 items-center justify-center gap-1.5 rounded-md border border-border bg-white px-5 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.25} aria-hidden />
          Order History
        </Link>
        <Link
          href={invoiceHref}
          target="_blank"
          className="flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-navy"
        >
          <FileText className="h-4 w-4" strokeWidth={2.25} aria-hidden />
          Download Invoice
        </Link>
      </div>
    </AccountCard>
  );
}

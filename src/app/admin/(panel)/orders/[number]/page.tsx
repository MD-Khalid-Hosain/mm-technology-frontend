import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ExternalLink, Mail, MessageSquare, PackageCheck, PackageSearch, Phone, Printer, StickyNote } from "lucide-react";
import { OrderNoteForm, OrderStatusForm, PaymentStatusForm } from "@/components/admin/orders/OrderControls";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { AdminEmptyState } from "@/components/admin/ui/AdminEmptyState";
import { OrderStatusBadge, PaymentStatusBadge, orderStatusLabel } from "@/components/admin/ui/Badge";
import { ButtonLink } from "@/components/admin/ui/Button";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { FormSkeleton } from "@/components/admin/ui/Skeletons";
import { cx } from "@/components/admin/ui/cx";
import { ProductImage } from "@/components/product/ProductImage";
import { requireAdmin } from "@/lib/api/admin-auth";
import { AdminApiError, getAdminOrder } from "@/lib/api/admin-orders";
import { formatBdt } from "@/lib/format";
import { adminPrintHref } from "@/lib/invoice";
import type { AdminOrder } from "@/types/admin-order";

export async function generateMetadata({ params }: PageProps<"/admin/orders/[number]">): Promise<Metadata> {
  const { number } = await params;
  return { title: `Order ${decodeURIComponent(number)}` };
}

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Dhaka",
});
const when = (iso: string) => dateTime.format(new Date(iso));

export default function OrderPage({ params }: PageProps<"/admin/orders/[number]">) {
  return (
    <div className="mx-auto max-w-7xl">
      <Suspense fallback={<FormSkeleton />}>
        <OrderView params={params} />
      </Suspense>
    </div>
  );
}

async function OrderView({ params }: { params: PageProps<"/admin/orders/[number]">["params"] }) {
  const number = decodeURIComponent((await params).number);
  const { token } = await requireAdmin(`/admin/orders/${encodeURIComponent(number)}`);
  const breadcrumbs = [{ label: "Dashboard", href: "/admin" }, { label: "Orders", href: "/admin/orders" }, { label: number }];

  let order: AdminOrder | null;
  try {
    order = await getAdminOrder(token, number);
  } catch (error) {
    console.error(error);
    return (
      <>
        <PageHeader title={`Order ${number}`} breadcrumbs={breadcrumbs} />
        <AdminCard>
          <AdminEmptyState
            icon={AlertTriangle}
            title="Could not load this order"
            description={error instanceof AdminApiError ? error.message : "The server did not respond. Reload the page to try again."}
          />
        </AdminCard>
      </>
    );
  }
  if (!order) {
    notFound();
  }

  return (
    <>
      <PageHeader
        title={`Order ${order.number}`}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>Placed {when(order.placedAt)}</span>
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </span>
        }
        breadcrumbs={breadcrumbs}
        actions={
          <>
            <ButtonLink href={adminPrintHref([order.number], "packing")} target="_blank" variant="secondary" icon={PackageCheck}>
              Packing slip
            </ButtonLink>
            <ButtonLink href={adminPrintHref([order.number])} target="_blank" icon={Printer}>
              Print invoice
            </ButtonLink>
          </>
        }
      />
      {/* Phones: one column ordered items → status → payment → delivery → activity (the columns
          use display: contents there, so each card's order-* applies). */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="contents lg:block lg:space-y-5">
          <div className="order-1 lg:order-none">
            <ItemsCard order={order} />
          </div>
          {order.note ? (
            <AdminCard title="Customer's note" className="order-2 lg:order-none">
              <p className="flex gap-2 whitespace-pre-line text-sm text-foreground">
                <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-muted" strokeWidth={2} aria-hidden />
                {order.note}
              </p>
            </AdminCard>
          ) : null}
          <AdminCard title="Activity" description="Status changes and internal notes, newest first." className="order-6 lg:order-none">
            <OrderNoteForm number={order.number} />
            <Activity order={order} />
          </AdminCard>
        </div>

        <div className="contents lg:block lg:space-y-5">
          <AdminCard title="Order status" className="order-3 lg:order-none">
            <OrderStatusForm key={order.status} number={order.number} status={order.status} allowed={order.allowedStatuses} />
          </AdminCard>
          <AdminCard title="Payment" className="order-4 lg:order-none">
            <p className="mb-3 text-sm">
              <span className="text-muted">Method:</span> <span className="font-medium">{order.paymentMethod}</span>
            </p>
            <PaymentStatusForm number={order.number} paymentStatus={order.paymentStatus} />
          </AdminCard>
          <AdminCard title="Delivery" className="order-5 lg:order-none">
            <Details order={order} />
          </AdminCard>
        </div>
      </div>
    </>
  );
}

function ItemsCard({ order }: { order: AdminOrder }) {
  const units = order.lines.reduce((sum, line) => sum + line.quantity, 0);
  return (
    <AdminCard title={`Items (${units})`} padded={false}>
      <ul className="divide-y divide-border">
        {order.lines.map((line, index) => (
          <li key={`${line.productId ?? line.slug}-${index}`} className="flex items-center gap-3 px-4 py-3 sm:px-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white">
              {line.image ? (
                <ProductImage src={line.image} alt="" width={44} height={44} className="h-10 w-10 object-contain" />
              ) : (
                <PackageSearch className="h-5 w-5 text-muted" strokeWidth={1.75} aria-hidden />
              )}
            </span>
            <div className="min-w-0 flex-1">
              {line.productId ? (
                <Link
                  href={`/${line.slug}`}
                  target="_blank"
                  className="line-clamp-2 text-sm font-medium leading-snug text-foreground hover:text-primary hover:underline"
                >
                  {line.name}
                  <ExternalLink className="ml-1 inline h-3 w-3 text-muted" strokeWidth={2.25} aria-label="(opens the store page)" />
                </Link>
              ) : (
                <p className="line-clamp-2 text-sm font-medium leading-snug">{line.name}</p>
              )}
              <p className="mt-0.5 text-xs text-muted">
                {line.quantity} × {formatBdt(line.price)}
              </p>
            </div>
            <span className="whitespace-nowrap text-sm font-semibold">{formatBdt(line.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="space-y-2 border-t border-border px-4 py-4 text-sm sm:px-5">
        <Row label="Subtotal" value={formatBdt(order.subtotal)} />
        {order.promo ? <Row label={`Promo (${order.promo.code})`} value={`− ${formatBdt(order.promo.discount)}`} tone="success" /> : null}
        {order.reward ? (
          <Row label={`Reward points (${order.reward.points})`} value={`− ${formatBdt(order.reward.discount)}`} tone="success" />
        ) : null}
        <Row label={`Shipping (${order.shippingMethod})`} value={order.shipping === 0 ? "Free" : formatBdt(order.shipping)} />
        <div className="flex items-center justify-between border-t border-border pt-3">
          <dt className="font-semibold">Total</dt>
          <dd className="text-lg font-bold text-primary">{formatBdt(order.total)}</dd>
        </div>
      </dl>
    </AdminCard>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "success" }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className={cx("whitespace-nowrap font-medium", tone === "success" && "text-success")}>{value}</dd>
    </div>
  );
}

function Details({ order }: { order: AdminOrder }) {
  const { address, customer } = order;
  return (
    <div className="space-y-4 text-sm">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Receiver</p>
        <p className="mt-1 font-medium">{address.name}</p>
        <a href={`tel:${address.phone}`} className="mt-0.5 inline-flex items-center gap-1.5 text-primary hover:underline">
          <Phone className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden />
          {address.phone}
        </a>
        <p className="mt-1 text-foreground/85">
          {address.address}, {address.area}, {address.district}
        </p>
        <p className="mt-1 text-muted">{order.shippingMethod}</p>
      </div>
      <div className="border-t border-border pt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Account</p>
        {customer ? (
          <>
            <Link
              href={`/admin/customers/${encodeURIComponent(customer.id)}`}
              className="mt-1 inline-block font-medium text-primary hover:underline"
            >
              {customer.name}
            </Link>
            <p className="mt-0.5 text-muted">{customer.phone}</p>
            {customer.email ? (
              <a href={`mailto:${customer.email}`} className="mt-0.5 inline-flex items-center gap-1.5 break-all text-primary hover:underline">
                <Mail className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} aria-hidden />
                {customer.email}
              </a>
            ) : null}
          </>
        ) : (
          <p className="mt-1 text-muted">The customer&rsquo;s account was deleted.</p>
        )}
      </div>
    </div>
  );
}

type Entry =
  | { kind: "event"; at: string; id: string; event: AdminOrder["events"][number] }
  | { kind: "note"; at: string; id: string; note: AdminOrder["notes"][number] };

const dotClass: Record<AdminOrder["status"], string> = {
  pending: "bg-brand-gold",
  processing: "bg-primary",
  shipped: "bg-navy",
  delivered: "bg-success",
  cancelled: "bg-danger",
};

const eventTitle = (event: AdminOrder["events"][number]) =>
  event.status === "pending" ? "Order placed" : `Marked ${orderStatusLabel(event.status)}`;
const sameText = (a: string, b: string) => a.trim().replace(/\.$/, "").toLowerCase() === b.toLowerCase();

function Activity({ order }: { order: AdminOrder }) {
  const entries: Entry[] = [
    ...order.events.map((event) => ({ kind: "event" as const, at: event.createdAt, id: `e${event.id}`, event })),
    ...order.notes.map((note) => ({ kind: "note" as const, at: note.createdAt, id: `n${note.id}`, note })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  return (
    <ol className="mt-5 space-y-0 border-t border-border pt-5">
      {entries.map((entry, index) => (
        <li key={entry.id} className="relative flex gap-3 pb-5 last:pb-0">
          {index < entries.length - 1 ? <span className="absolute left-[7px] top-5 h-full w-px bg-border" aria-hidden /> : null}
          {entry.kind === "event" ? (
            <>
              <span className={cx("relative mt-1 h-3.5 w-3.5 shrink-0 rounded-full ring-4 ring-white", dotClass[entry.event.status])} aria-hidden />
              <div className="min-w-0 text-sm">
                <p>
                  <span className="font-semibold">{eventTitle(entry.event)}</span>{" "}
                  <span className="text-muted">by {entry.event.by}</span>
                </p>
                {/* Laravel stores "Order placed" as the placing event's note: don't repeat the title. */}
                {entry.event.note && !sameText(entry.event.note, eventTitle(entry.event)) ? (
                  <p className="mt-1 whitespace-pre-line text-foreground/85">{entry.event.note}</p>
                ) : null}
                <p className="mt-1 text-xs text-muted">
                  {when(entry.at)}
                  {entry.event.notified ? " · SMS sent to the customer" : ""}
                </p>
              </div>
            </>
          ) : (
            <>
              <span className="relative mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-white ring-4 ring-white" aria-hidden>
                <StickyNote className="h-3.5 w-3.5 text-muted" strokeWidth={2} />
              </span>
              <div className="min-w-0 flex-1 rounded-md bg-background px-3 py-2 text-sm">
                <p className="text-xs text-muted">
                  <span className="font-semibold text-foreground">Note</span> by {entry.note.by} · {when(entry.at)}
                </p>
                <p className="mt-1 whitespace-pre-line break-words">{entry.note.body}</p>
              </div>
            </>
          )}
        </li>
      ))}
    </ol>
  );
}

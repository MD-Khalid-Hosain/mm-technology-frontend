import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, CheckCircle2, Clock, Phone, XCircle } from "lucide-react";
import { paymentLabel } from "@/components/account/OrdersTable";
import { ProductImage } from "@/components/product/ProductImage";
import { Container } from "@/components/ui/Container";
import { getOrderDetail } from "@/lib/api/cart";
import { requireSession } from "@/lib/api/account";
import { productHref } from "@/lib/catalog";
import { formatBdt } from "@/lib/format";
import { siteContact } from "@/lib/site";
import type { OrderDetail } from "@/types/account";

export const metadata: Metadata = {
  title: "Order Placed",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/checkout/success/[number]">;

/*
 * Order confirmation. After online payment Laravel sends the customer back to
 * /checkout/success/{number}?payment=success|failed|cancelled. The order's
 * paymentStatus is the source of truth; ?payment only says how they came back.
 */
export default function OrderPlacedPage({ params, searchParams }: Props) {
  return (
    <Container className="py-6 md:py-10">
      <Suspense fallback={<div className="mx-auto h-[560px] max-w-3xl animate-pulse rounded-lg border border-border bg-white motion-reduce:animate-none" aria-hidden />}>
        <OrderPlaced params={params} searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

/**
 * - placed: no ?payment (Cash on Delivery): the confirmation as it always was.
 * - paid: payment received (whatever ?payment says).
 * - confirming: back with ?payment=success, but the gateway has not confirmed it yet.
 * - failed / cancelled: the payment did not go through; the order waits 30 minutes.
 * - closed: the order was cancelled meanwhile (e.g. after those 30 minutes).
 */
type Outcome = "placed" | "paid" | "confirming" | "failed" | "cancelled" | "closed";

function outcomeOf(order: OrderDetail, payment: unknown): Outcome {
  if (order.paymentStatus === "paid") {
    return "paid";
  }
  if (payment !== "success" && payment !== "failed" && payment !== "cancelled") {
    return "placed";
  }
  if (order.status === "cancelled") {
    return "closed";
  }
  return payment === "success" ? "confirming" : payment;
}

async function OrderPlaced({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const { number } = await params;
  const { token, session } = await requireSession(`/checkout/success/${encodeURIComponent(number)}`);
  const order = await getOrderDetail(token, session, number);
  if (!order) {
    notFound();
  }

  const payment = (await searchParams).payment;
  const outcome = outcomeOf(order, Array.isArray(payment) ? payment[0] : payment);
  const unpaid = outcome === "failed" || outcome === "cancelled";

  const row = "flex justify-between gap-3 text-sm";
  const orderNumber = <strong className="text-foreground">#{order.number}</strong>;
  const callUs = (
    <a href={siteContact.hotlineHref} className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
      <Phone className="h-3.5 w-3.5" strokeWidth={2.25} aria-hidden />
      {siteContact.hotlineLabel}
    </a>
  );

  return (
    <div className="mx-auto max-w-3xl overflow-hidden rounded-lg border border-border bg-white shadow-[0_8px_24px_rgba(9,43,80,0.06)]">
      <div className="flex flex-col items-center border-b border-border px-6 py-8 text-center">
        {unpaid ? (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-orange/10 text-brand-orange">
            <AlertTriangle className="h-9 w-9" strokeWidth={2} aria-hidden />
          </span>
        ) : outcome === "closed" ? (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-danger/10 text-danger">
            <XCircle className="h-9 w-9" strokeWidth={2} aria-hidden />
          </span>
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-success">
            <CheckCircle2 className="h-9 w-9" strokeWidth={2} aria-hidden />
          </span>
        )}

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-navy">
          {unpaid ? "Payment not completed" : outcome === "closed" ? "Order cancelled" : "Thank you for your order!"}
        </h1>

        {unpaid ? (
          <p className="mt-1.5 max-w-xl text-sm text-muted">
            {outcome === "cancelled" ? "You cancelled the payment." : "Your payment didn’t go through."} Your order{" "}
            {orderNumber} is reserved for 30 minutes; after that it is cancelled.
          </p>
        ) : outcome === "closed" ? (
          <p className="mt-1.5 max-w-xl text-sm text-muted">
            Order {orderNumber} has been cancelled because the payment wasn&apos;t completed.
          </p>
        ) : (
          <p className="mt-1.5 text-sm text-muted">
            Order {orderNumber} has been placed. We&apos;ll call{" "}
            <strong className="text-foreground">{order.address.phone}</strong> to confirm it.
          </p>
        )}

        {outcome === "paid" && (
          <p
            role="status"
            className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/5 px-3.5 py-1.5 text-sm font-semibold text-success"
          >
            <CheckCircle2 className="h-4 w-4" strokeWidth={2.25} aria-hidden />
            Payment received.
          </p>
        )}
        {outcome === "confirming" && (
          <p
            role="status"
            className="mt-4 flex max-w-xl items-start gap-2 rounded-md border border-primary/20 bg-primary/5 px-3.5 py-2.5 text-left text-[13px] text-primary"
          >
            <Clock className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
            <span>
              We&apos;re waiting for the payment provider to confirm your payment. This usually takes a minute: refresh
              this page to check.
            </span>
          </p>
        )}
        {(unpaid || outcome === "closed" || outcome === "confirming") && (
          <p className="mt-3 text-sm text-muted">
            {outcome === "closed" ? "Money taken from your account? Call us on " : "Need help? Call us on "}
            {callUs}
          </p>
        )}
      </div>

      <div className="grid gap-6 p-6 sm:grid-cols-2">
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Delivery to</h2>
          <address className="mt-2 text-sm not-italic leading-relaxed">
            <span className="font-semibold">{order.address.name}</span>
            <br />
            {order.address.address}, {order.address.area}, {order.address.district}
            <br />
            {order.address.phone}
          </address>
        </section>
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">Delivery &amp; payment</h2>
          <p className="mt-2 text-sm leading-relaxed">
            {order.shippingMethod}
            <br />
            {order.paymentMethod}
            <br />
            <span className="text-muted">Payment status:</span>{" "}
            {/* Neutral when unpaid: that is normal for Cash on Delivery. */}
            <span className={`font-semibold ${order.paymentStatus === "paid" ? "text-success" : "text-foreground"}`}>
              {paymentLabel[order.paymentStatus]}
            </span>
          </p>
        </section>
      </div>

      <ul className="divide-y divide-border border-y border-border">
        {order.lines.map((line) => (
          <li key={line.productId} className="flex items-center gap-3 px-6 py-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded border border-border bg-white p-1">
              <ProductImage src={line.image} alt="" width={48} height={48} sizes="48px" className="max-h-full w-auto object-contain" />
            </span>
            <div className="min-w-0 flex-1">
              <Link href={productHref(line.slug)} className="line-clamp-2 text-sm font-medium hover:text-primary">
                {line.name}
              </Link>
              <p className="text-xs text-muted">
                {line.quantity} × {formatBdt(line.price)}
              </p>
            </div>
            <span className="shrink-0 text-sm font-semibold">{formatBdt(line.lineTotal)}</span>
          </li>
        ))}
      </ul>

      <dl className="ml-auto max-w-sm space-y-2 px-6 py-5">
        <div className={row}>
          <dt className="text-muted">Subtotal</dt>
          <dd>{formatBdt(order.subtotal)}</dd>
        </div>
        {order.discount > 0 && (
          <div className={row}>
            <dt className="text-muted">Discount</dt>
            <dd className="text-success">− {formatBdt(order.discount)}</dd>
          </div>
        )}
        <div className={row}>
          <dt className="text-muted">Shipping</dt>
          <dd>{order.shipping === 0 ? "Free" : formatBdt(order.shipping)}</dd>
        </div>
        <div className={`${row} border-t border-border pt-2.5`}>
          <dt className="text-base font-bold text-navy">Total</dt>
          <dd className="text-lg font-bold text-primary">{formatBdt(order.total)}</dd>
        </div>
      </dl>

      <div className="flex flex-col gap-2.5 border-t border-border bg-background/50 px-6 py-5 sm:flex-row sm:justify-end">
        <Link
          href="/user/orders"
          className="flex h-11 items-center justify-center rounded-md border border-primary px-5 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
        >
          View Order History
        </Link>
        <Link
          href="/"
          className="flex h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-navy"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

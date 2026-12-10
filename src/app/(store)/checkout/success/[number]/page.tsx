import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { ProductImage } from "@/components/product/ProductImage";
import { Container } from "@/components/ui/Container";
import { getOrderDetail } from "@/lib/api/cart";
import { requireSession } from "@/lib/api/account";
import { productHref } from "@/lib/catalog";
import { formatBdt } from "@/lib/format";

export const metadata: Metadata = {
  title: "Order Placed",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/checkout/success/[number]">;

export default function OrderPlacedPage({ params }: Props) {
  return (
    <Container className="py-6 md:py-10">
      <Suspense fallback={<div className="mx-auto h-[560px] max-w-3xl animate-pulse rounded-lg border border-border bg-white motion-reduce:animate-none" aria-hidden />}>
        <OrderPlaced params={params} />
      </Suspense>
    </Container>
  );
}

async function OrderPlaced({ params }: { params: Props["params"] }) {
  const { number } = await params;
  const { token, session } = await requireSession(`/checkout/success/${encodeURIComponent(number)}`);
  const order = await getOrderDetail(token, session, number);
  if (!order) {
    notFound();
  }

  const row = "flex justify-between gap-3 text-sm";
  return (
    <div className="mx-auto max-w-3xl overflow-hidden rounded-lg border border-border bg-white shadow-[0_8px_24px_rgba(9,43,80,0.06)]">
      <div className="flex flex-col items-center border-b border-border px-6 py-8 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-success">
          <CheckCircle2 className="h-9 w-9" strokeWidth={2} aria-hidden />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-navy">Thank you for your order!</h1>
        <p className="mt-1.5 text-sm text-muted">
          Order <strong className="text-foreground">#{order.number}</strong> has been placed. We&apos;ll call{" "}
          <strong className="text-foreground">{order.address.phone}</strong> to confirm it.
        </p>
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

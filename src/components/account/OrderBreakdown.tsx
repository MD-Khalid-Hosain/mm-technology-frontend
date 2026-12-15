import Link from "next/link";
import { paymentLabel } from "@/components/account/OrdersTable";
import { ProductImage } from "@/components/product/ProductImage";
import { productHref } from "@/lib/catalog";
import { formatBdt } from "@/lib/format";
import type { OrderDetail } from "@/types/account";

const row = "flex justify-between gap-3 text-sm";

/** Delivery address, delivery & payment, items and totals of one order (confirmation and account order pages). */
export function OrderBreakdown({ order }: { order: OrderDetail }) {
  return (
    <>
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
    </>
  );
}

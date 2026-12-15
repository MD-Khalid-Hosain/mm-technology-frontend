/* eslint-disable @next/next/no-img-element -- a plain <img> prints reliably; the logo is a small local PNG */
import { BRAND_LOGO_HEIGHT, BRAND_LOGO_SRC, BRAND_LOGO_WIDTH } from "@/lib/site";
import { formatBdt } from "@/lib/format";
import { takaInWords } from "@/lib/invoice";
import type { InvoiceDocument, InvoiceKind, StoreDetails } from "@/types/invoice";

/*
 * One A4 invoice or packing slip. Server component, no client code: the print page wraps
 * one or more sheets with a toolbar. Each sheet starts on a new printed page.
 */

const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });
const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Dhaka",
});

const STATUS_LABEL: Record<InvoiceDocument["status"], string> = {
  pending: "Pending",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** Big stamp next to the title: what matters most at a glance. */
function stamp(doc: InvoiceDocument): { text: string; className: string } {
  if (doc.status === "cancelled") return { text: "Cancelled", className: "border-danger text-danger" };
  if (doc.paymentStatus === "refunded") return { text: "Refunded", className: "border-muted text-muted" };
  if (doc.amountDue === 0) return { text: "Paid", className: "border-success text-success" };
  return { text: `Due ${formatBdt(doc.amountDue)}`, className: "border-brand-orange text-brand-orange-strong" };
}

function Party({ title, lines }: { title: string; lines: (string | null | undefined)[] }) {
  const shown = lines.filter(Boolean);
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">{title}</p>
      <div className="mt-1.5 space-y-0.5 text-[12.5px] leading-snug text-foreground">
        {shown.length ? (
          shown.map((line, i) => (
            <p key={i} className={i === 0 ? "font-semibold" : "[overflow-wrap:anywhere]"}>
              {line}
            </p>
          ))
        ) : (
          <p className="text-muted">—</p>
        )}
      </div>
    </div>
  );
}

export function InvoiceSheet({
  doc,
  store,
  kind,
  printedAt,
}: {
  doc: InvoiceDocument;
  store: StoreDetails;
  kind: InvoiceKind;
  /** ISO time the page was made (read by the page at request time). */
  printedAt: string;
}) {
  const packing = kind === "packing";
  const s = stamp(doc);
  const units = doc.lines.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <article
      aria-label={`${packing ? "Packing slip" : "Invoice"} ${doc.number}`}
      className="invoice-sheet mx-auto flex w-full max-w-[210mm] flex-col bg-white px-6 py-8 text-foreground shadow-sm ring-1 ring-border [print-color-adjust:exact] sm:px-[14mm] sm:py-[12mm] print:max-w-none print:break-after-page print:p-0 print:shadow-none print:ring-0 print:last:break-after-auto"
    >
      {/* Seller and title */}
      <header className="flex flex-col gap-5 border-b-2 border-navy pb-5 sm:flex-row sm:items-start sm:justify-between print:flex-row print:items-start print:justify-between">
        <div className="min-w-0">
          <img src={BRAND_LOGO_SRC} width={BRAND_LOGO_WIDTH} height={BRAND_LOGO_HEIGHT} alt={store.name} className="h-11 w-auto object-contain" />
          <div className="mt-3 space-y-0.5 text-[12px] leading-snug text-foreground/85">
            <p className="text-sm font-bold text-navy">{store.name}</p>
            <p className="whitespace-pre-line">{store.address}</p>
            <p>
              {store.phone} · {store.email}
            </p>
            {store.tradeLicence ? <p>Trade licence: {store.tradeLicence}</p> : null}
          </div>
        </div>
        <div className="shrink-0 sm:text-right print:text-right">
          <p className="text-[26px] font-extrabold uppercase leading-none tracking-[0.08em] text-navy">{packing ? "Packing slip" : "Invoice"}</p>
          <dl className="mt-3 grid grid-cols-[auto_auto] justify-start gap-x-4 gap-y-0.5 text-[12px] sm:justify-end print:justify-end">
            <dt className="text-muted">{packing ? "Order no." : "Invoice no."}</dt>
            <dd className="font-semibold">{doc.number}</dd>
            <dt className="text-muted">Order date</dt>
            <dd className="font-semibold">{date.format(new Date(doc.placedAt))}</dd>
            <dt className="text-muted">Order status</dt>
            <dd className="font-semibold">{STATUS_LABEL[doc.status]}</dd>
          </dl>
          {packing ? null : (
            <p className={`mt-3 inline-block -rotate-2 rounded-md border-2 px-3 py-1 text-sm font-extrabold uppercase tracking-wider ${s.className}`}>
              {s.text}
            </p>
          )}
        </div>
      </header>

      {/* Parties */}
      <section className="grid gap-5 border-b border-border py-5 sm:grid-cols-3 print:grid-cols-3">
        <Party title="Bill to" lines={doc.customer ? [doc.customer.name, doc.customer.phone, doc.customer.email] : []} />
        <Party
          title="Ship to"
          lines={[doc.address.name, doc.address.phone, doc.address.address, `${doc.address.area}, ${doc.address.district}`]}
        />
        <Party title="Payment & delivery" lines={[doc.paymentMethod, doc.shippingMethod]} />
      </section>

      {packing ? (
        <p
          className={`mt-5 rounded-md border-2 px-4 py-3 text-center text-base font-extrabold ${
            doc.amountDue > 0 ? "border-brand-orange bg-brand-orange/5 text-brand-orange-strong" : "border-success bg-success/5 text-success"
          }`}
        >
          {doc.status === "cancelled"
            ? "Order cancelled: do not send"
            : doc.amountDue > 0
              ? `Collect from customer: ${formatBdt(doc.amountDue)}`
              : "Paid in full: collect nothing"}
        </p>
      ) : null}

      {/* Items */}
      <table className="mt-5 w-full border-collapse text-[12.5px]">
        <thead>
          <tr className="whitespace-nowrap bg-navy text-left text-[10.5px] font-bold uppercase tracking-wider text-white">
            <th scope="col" className="w-8 px-2 py-2 text-center">
              #
            </th>
            <th scope="col" className="px-2 py-2">
              Item
            </th>
            {packing ? null : (
              <th scope="col" className="px-2 py-2 text-right">
                Unit price
              </th>
            )}
            <th scope="col" className="w-12 px-2 py-2 text-center">
              Qty
            </th>
            <th scope="col" className={`px-2 py-2 ${packing ? "w-16 text-center" : "text-right"}`}>
              {packing ? "Packed" : "Amount"}
            </th>
          </tr>
        </thead>
        <tbody>
          {doc.lines.map((line, i) => (
            <tr key={i} className="break-inside-avoid border-b border-border align-top">
              <td className="px-2 py-2.5 text-center text-muted">{i + 1}</td>
              <td className="px-2 py-2.5">
                <p className="font-medium leading-snug">{line.name}</p>
                {line.sku || line.warranty ? (
                  <p className="mt-0.5 text-[11px] text-muted">
                    {[line.sku ? `SKU ${line.sku}` : null, line.warranty ? `Warranty ${line.warranty}` : null].filter(Boolean).join(" · ")}
                  </p>
                ) : null}
              </td>
              {packing ? null : <td className="whitespace-nowrap px-2 py-2.5 text-right">{formatBdt(line.price)}</td>}
              <td className="px-2 py-2.5 text-center font-semibold">{line.quantity}</td>
              <td className="whitespace-nowrap px-2 py-2.5 text-right font-semibold">
                {packing ? <span className="mx-auto block h-4 w-4 rounded-sm border-2 border-foreground/50" aria-hidden /> : formatBdt(line.lineTotal)}
              </td>
            </tr>
          ))}
        </tbody>
        {packing ? (
          <tfoot>
            <tr>
              <td colSpan={2} className="px-2 py-2.5 text-right font-semibold">
                Total units
              </td>
              <td className="px-2 py-2.5 text-center font-bold">{units}</td>
              <td />
            </tr>
          </tfoot>
        ) : null}
      </table>

      {/* Totals */}
      {packing ? null : (
        <section className="mt-4 flex break-inside-avoid flex-col-reverse gap-4 sm:flex-row sm:items-start sm:justify-between print:flex-row print:items-start print:justify-between">
          <div className="max-w-sm text-[12px]">
            <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted">Amount in words</p>
            <p className="mt-1 font-medium">{takaInWords(doc.total)}</p>
          </div>
          <dl className="w-full text-[12.5px] sm:w-72 print:w-72">
            <div className="flex justify-between py-1">
              <dt className="text-muted">Subtotal</dt>
              <dd>{formatBdt(doc.subtotal)}</dd>
            </div>
            {doc.discounts.map((discount) => (
              <div key={discount.label} className="flex justify-between gap-3 py-1">
                <dt className="text-muted">{discount.label}</dt>
                <dd className="whitespace-nowrap text-success">−{formatBdt(discount.amount)}</dd>
              </div>
            ))}
            <div className="flex justify-between py-1">
              <dt className="text-muted">Delivery ({doc.shippingMethod})</dt>
              <dd>{doc.shipping ? formatBdt(doc.shipping) : "Free"}</dd>
            </div>
            <div className="mt-1 flex justify-between border-t-2 border-navy py-1.5 text-sm font-bold text-navy">
              <dt>Total</dt>
              <dd>{formatBdt(doc.total)}</dd>
            </div>
            <div className="flex justify-between py-1">
              <dt className="text-muted">Paid</dt>
              <dd>{formatBdt(doc.amountPaid)}</dd>
            </div>
            <div className="flex justify-between rounded bg-background px-2 py-1.5 font-bold">
              <dt>Amount due</dt>
              <dd className={doc.amountDue > 0 ? "text-brand-orange-strong" : "text-success"}>{formatBdt(doc.amountDue)}</dd>
            </div>
          </dl>
        </section>
      )}

      {doc.note ? (
        <p className="mt-5 break-inside-avoid rounded-md border border-border px-3 py-2 text-[12px]">
          <span className="font-semibold">Customer note: </span>
          <span className="whitespace-pre-line">{doc.note}</span>
        </p>
      ) : null}

      {/* Footer: pushed to the bottom of the screen sheet; follows the content when printed */}
      <footer className="mt-auto break-inside-avoid pt-10">
        {!packing && store.invoiceNote ? <p className="whitespace-pre-line text-[11px] leading-relaxed text-muted">{store.invoiceNote}</p> : null}
        <div className="mt-10 grid grid-cols-2 gap-10 text-[11px] text-muted">
          <p className="border-t border-foreground/40 pt-1.5 text-center">{packing ? "Received by (customer)" : "Customer signature"}</p>
          <p className="border-t border-foreground/40 pt-1.5 text-center">For {store.name}</p>
        </div>
        <p className="mt-6 text-center text-[10.5px] text-muted">
          Thank you for shopping with {store.name.replace(/\.+$/, "")}. Printed {dateTime.format(new Date(printedAt))}.
        </p>
      </footer>
    </article>
  );
}

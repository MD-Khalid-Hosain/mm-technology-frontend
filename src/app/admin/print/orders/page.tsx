import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { InvoiceSheet } from "@/components/invoice/InvoiceSheet";
import { PrintToolbar } from "@/components/invoice/PrintToolbar";
import { requireAdmin } from "@/lib/api/admin-auth";
import { AdminApiError, getAdminOrder } from "@/lib/api/admin-orders";
import { getAdminSettings } from "@/lib/api/admin-settings";
import { DEFAULT_STORE_DETAILS, invoiceFromAdminOrder, MAX_PRINT_ORDERS } from "@/lib/invoice";
import type { AdminOrder } from "@/types/admin-order";
import type { InvoiceKind } from "@/types/invoice";

/*
 * Printable invoices or packing slips for one or more orders, outside the admin panel chrome:
 *   /admin/print/orders?numbers=MM-100101,MM-100102&doc=invoice|packing
 * One order per printed A4 page. "Save as PDF" is the browser's print dialog.
 */

export const metadata: Metadata = { title: "Print orders" };

export default function PrintOrdersPage({ searchParams }: PageProps<"/admin/print/orders">) {
  return (
    <div className="min-h-screen bg-[#e9edf2] print:bg-white">
      {/* A4 with a small margin; only this page sets it. */}
      <style>{"@page { size: A4; margin: 12mm; } @media print { body { background: #fff; } }"}</style>
      <Suspense fallback={<p className="p-10 text-center text-sm text-muted">Preparing the documents…</p>}>
        <PrintOrders searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

async function PrintOrders({ searchParams }: { searchParams: PageProps<"/admin/print/orders">["searchParams"] }) {
  const params = await searchParams;
  const kind: InvoiceKind = one(params.doc) === "packing" ? "packing" : "invoice";
  const numbers = [
    ...new Set(
      one(params.numbers)
        .split(",")
        .map((number) => number.trim().toUpperCase())
        .filter((number) => /^[\w-]{1,30}$/.test(number)),
    ),
  ].slice(0, MAX_PRINT_ORDERS);
  const query = (doc: InvoiceKind) => `/admin/print/orders?numbers=${encodeURIComponent(numbers.join(","))}&doc=${doc}`;
  const { token } = await requireAdmin(query(kind));
  const single = numbers.length === 1;
  const back = single
    ? { href: `/admin/orders/${encodeURIComponent(numbers[0])}`, label: `Back to order ${numbers[0]}` }
    : { href: "/admin/orders", label: "Back to orders" };

  if (numbers.length === 0) {
    return <Message title="No orders to print" text="Choose orders in the Orders list, then Print invoices." back={back} />;
  }

  let orders: (AdminOrder | null)[];
  let store = DEFAULT_STORE_DETAILS;
  try {
    const [found, settings] = await Promise.all([
      Promise.all(numbers.map((number) => getAdminOrder(token, number))),
      getAdminSettings(token).catch((error) => {
        console.error(error);
        return null;
      }),
    ]);
    orders = found;
    store = settings?.storeDetails ?? DEFAULT_STORE_DETAILS;
  } catch (error) {
    console.error(error);
    return (
      <Message
        title="Could not load the orders"
        text={error instanceof AdminApiError ? error.message : "The server did not respond. Reload the page to try again."}
        back={back}
      />
    );
  }

  await io(); // "Printed at" reads the clock
  const printedAt = new Date().toISOString();
  const missing = numbers.filter((_, i) => !orders[i]);
  const docs = orders.filter((order): order is AdminOrder => order !== null).map(invoiceFromAdminOrder);
  const noun = kind === "packing" ? "packing slip" : "invoice";

  return (
    <>
      <PrintToolbar
        title={`${docs.length} ${noun}${docs.length === 1 ? "" : "s"}${single ? ` · ${numbers[0]}` : ""}`}
        backHref={back.href}
        backLabel={back.label}
        switchHref={query(kind === "packing" ? "invoice" : "packing")}
        switchLabel={kind === "packing" ? "Show invoice" : "Show packing slip"}
      />
      {missing.length ? (
        <p role="alert" className="mx-auto mt-4 max-w-[210mm] rounded-md border border-danger/25 bg-danger/5 px-4 py-2 text-sm font-medium text-danger print:hidden">
          Not found, left out: {missing.join(", ")}
        </p>
      ) : null}
      <div className="flex flex-col gap-6 px-3 py-6 sm:px-6 print:block print:p-0">
        {docs.map((doc) => (
          <InvoiceSheet key={doc.number} doc={doc} store={store} kind={kind} printedAt={printedAt} />
        ))}
      </div>
    </>
  );
}

function Message({ title, text, back }: { title: string; text: string; back: { href: string; label: string } }) {
  return (
    <div className="mx-auto max-w-md px-6 py-16 text-center">
      <p className="text-lg font-semibold text-navy">{title}</p>
      <p className="mt-2 text-sm text-muted">{text}</p>
      <a href={back.href} className="mt-5 inline-block text-sm font-semibold text-primary hover:underline">
        {back.label}
      </a>
    </div>
  );
}

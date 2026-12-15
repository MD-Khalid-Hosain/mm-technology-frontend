import type { Metadata } from "next";
import { Suspense } from "react";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { InvoiceSheet } from "@/components/invoice/InvoiceSheet";
import { PrintToolbar } from "@/components/invoice/PrintToolbar";
import { requireSession } from "@/lib/api/account";
import { getOrderDetail } from "@/lib/api/cart";
import { getStoreDetails } from "@/lib/api/store-details";
import { invoiceFromCustomerOrder } from "@/lib/invoice";

/*
 * A customer's own invoice, without the store header and footer so it prints cleanly.
 * "Download" = the browser's Print → Save as PDF.
 */

export async function generateMetadata({ params }: PageProps<"/user/orders/[number]/invoice">): Promise<Metadata> {
  const { number } = await params;
  return { title: `Invoice #${decodeURIComponent(number)}`, robots: { index: false, follow: false } };
}

export default function CustomerInvoicePage({ params }: PageProps<"/user/orders/[number]/invoice">) {
  return (
    <div className="min-h-screen bg-[#e9edf2] print:bg-white">
      <style>{"@page { size: A4; margin: 12mm; } @media print { body { background: #fff; } }"}</style>
      <Suspense fallback={<p className="p-10 text-center text-sm text-muted">Preparing your invoice…</p>}>
        <CustomerInvoice params={params} />
      </Suspense>
    </div>
  );
}

async function CustomerInvoice({ params }: { params: PageProps<"/user/orders/[number]/invoice">["params"] }) {
  const number = decodeURIComponent((await params).number);
  const orderHref = `/user/orders/${encodeURIComponent(number)}`;
  const { token, session } = await requireSession(`${orderHref}/invoice`);
  const [order, store] = await Promise.all([getOrderDetail(token, session, number), getStoreDetails()]);
  if (!order) {
    notFound();
  }
  await io(); // "Printed at" reads the clock
  const { customer } = session;
  const doc = invoiceFromCustomerOrder(order, { name: customer.name, phone: customer.phone ?? "", email: customer.email ?? null });

  return (
    <>
      <PrintToolbar title={`Invoice #${order.number}`} backHref={orderHref} backLabel="Back to your order" />
      <div className="px-3 py-6 sm:px-6 print:p-0">
        <InvoiceSheet doc={doc} store={store} kind="invoice" printedAt={new Date().toISOString()} />
      </div>
    </>
  );
}

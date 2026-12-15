import type { OrderDetail } from "@/types/account";
import type { AdminOrder } from "@/types/admin-order";
import type { InvoiceDocument, StoreDetails } from "@/types/invoice";
import { siteContact } from "@/lib/site";

/*
 * Order → invoice. Works before and after Laravel sends the B10.8 fields: a missing SKU or
 * warranty prints nothing, a missing amountPaid is worked out from the payment status.
 */

/** Most orders printed at once (bulk print from the orders list). */
export const MAX_PRINT_ORDERS = 50;

/** Admin print page for invoices or packing slips of these orders. */
export const adminPrintHref = (numbers: string[], doc: "invoice" | "packing" = "invoice") =>
  `/admin/print/orders?numbers=${encodeURIComponent(numbers.join(","))}&doc=${doc}`;

/** Printed until Store Settings → Invoice details is filled in. */
export const DEFAULT_STORE_DETAILS: StoreDetails = {
  name: "MM Technology",
  address: siteContact.address,
  phone: siteContact.hotlineLabel.replace(/^\(\+88\)\s*/, ""),
  email: siteContact.email,
  tradeLicence: null,
  invoiceNote: "Please keep this invoice for warranty claims.",
};

function money(order: Pick<AdminOrder, "status" | "paymentStatus" | "total" | "amountPaid">) {
  const paid = order.amountPaid ?? (order.paymentStatus === "paid" ? order.total : 0);
  // Nothing is owed on a cancelled or refunded order.
  const due = order.status === "cancelled" || order.paymentStatus === "refunded" ? 0 : Math.max(0, order.total - paid);
  return { amountPaid: paid, amountDue: due };
}

export function invoiceFromAdminOrder(order: AdminOrder): InvoiceDocument {
  return {
    number: order.number,
    placedAt: order.placedAt,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    shippingMethod: order.shippingMethod,
    customer: order.customer ? { name: order.customer.name, phone: order.customer.phone, email: order.customer.email } : null,
    address: order.address,
    lines: order.lines.map((line) => ({
      name: line.name,
      sku: line.sku ?? null,
      warranty: line.warranty ?? null,
      price: line.price,
      quantity: line.quantity,
      lineTotal: line.lineTotal,
    })),
    subtotal: order.subtotal,
    discounts: [
      ...(order.promo ? [{ label: `Promo code ${order.promo.code}`, amount: order.promo.discount }] : []),
      ...(order.reward ? [{ label: `Reward points (${order.reward.points})`, amount: order.reward.discount }] : []),
    ],
    shipping: order.shipping,
    total: order.total,
    ...money(order),
    note: order.note || null,
  };
}

export function invoiceFromCustomerOrder(
  order: OrderDetail,
  customer: { name: string; phone: string; email: string | null },
): InvoiceDocument {
  return {
    number: order.number,
    placedAt: order.placedAt,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    shippingMethod: order.shippingMethod,
    customer,
    address: order.address,
    lines: order.lines.map((line) => ({
      name: line.name,
      sku: line.sku ?? null,
      warranty: line.warranty ?? null,
      price: line.price,
      quantity: line.quantity,
      lineTotal: line.lineTotal,
    })),
    subtotal: order.subtotal,
    discounts: order.discount > 0 ? [{ label: "Discount", amount: order.discount }] : [],
    shipping: order.shipping,
    total: order.total,
    ...money(order),
    note: order.note || null,
  };
}

const ONES = [
  "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function belowHundred(n: number): string {
  return n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? `-${ONES[n % 10]}` : ""}`;
}

function belowThousand(n: number): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  return [hundreds ? `${ONES[hundreds]} Hundred` : "", rest ? belowHundred(rest) : ""].filter(Boolean).join(" ");
}

/** 1080 → "Taka One Thousand Eighty Only"; uses lakh and crore like Bangladeshi invoices. */
export function takaInWords(amount: number): string {
  let n = Math.floor(Math.abs(amount));
  if (n === 0) return "Taka Zero Only";
  const parts: string[] = [];
  const crore = Math.floor(n / 10_000_000);
  n %= 10_000_000;
  const lakh = Math.floor(n / 100_000);
  n %= 100_000;
  const thousand = Math.floor(n / 1000);
  n %= 1000;
  if (crore) parts.push(`${crore >= 100 ? takaInWords(crore).replace(/^Taka | Only$/g, "") : belowHundred(crore)} Crore`);
  if (lakh) parts.push(`${belowHundred(lakh)} Lakh`);
  if (thousand) parts.push(`${belowHundred(thousand)} Thousand`);
  if (n) parts.push(belowThousand(n));
  return `Taka ${parts.join(" ")} Only`;
}

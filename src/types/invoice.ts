import type { DeliveryAddress, OrderStatus, PaymentStatus } from "@/types/account";

/*
 * Order invoices and packing slips (docs/backend-prompts.md B10.8). The admin prints them from
 * the order page or the orders list; customers download theirs from their account.
 */

/** The seller block at the top of every invoice (admin Store Settings → Invoice details). */
export type StoreDetails = {
  /** Business name as it should appear on invoices. */
  name: string;
  /** Postal address, may span lines. */
  address: string;
  phone: string;
  email: string;
  /** Trade licence number; null = not printed. */
  tradeLicence: string | null;
  /** Small print under the totals, e.g. warranty and return terms; null = none. */
  invoiceNote: string | null;
};

export type InvoiceLine = {
  name: string;
  sku: string | null;
  warranty: string | null;
  price: number;
  quantity: number;
  lineTotal: number;
};

/** Everything one invoice or packing slip prints, from an admin order or a customer's own order. */
export type InvoiceDocument = {
  /** The order number is also the invoice number. */
  number: string;
  placedAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  shippingMethod: string;
  /** The account that placed the order ("Bill to"); null when unknown. */
  customer: { name: string; phone: string; email: string | null } | null;
  /** Delivery receiver and address ("Ship to"). */
  address: DeliveryAddress;
  lines: InvoiceLine[];
  subtotal: number;
  /** Discount lines; the customer view only has one combined "Discount". */
  discounts: { label: string; amount: number }[];
  shipping: number;
  total: number;
  amountPaid: number;
  amountDue: number;
  note: string | null;
};

export type InvoiceKind = "invoice" | "packing";

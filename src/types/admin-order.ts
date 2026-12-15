import type { DeliveryAddress, OrderStatus, PaymentStatus } from "@/types/account";

export type AdminOrderQuery = {
  /** Order number, receiver name or phone. */
  q: string;
  /** "" = every status. */
  status: string;
  paymentStatus: string;
  /** "" | "today" | "7d" | "30d" (Asia/Dhaka days). */
  period: string;
  /** placed | -placed | total | -total ("" = -placed, newest first). */
  sort: string;
  page: number;
  perPage: number;
};

/** One row of the admin orders list. Customer = the delivery receiver (who staff call). */
export type AdminOrderListItem = {
  id: string;
  number: string;
  /** ISO date-time. */
  placedAt: string;
  customerName: string;
  customerPhone: string;
  /** Units ordered. */
  itemCount: number;
  total: number;
  paymentStatus: PaymentStatus;
  /** Payment method label, e.g. "Cash on Delivery". */
  paymentMethod: string;
  status: OrderStatus;
};

/** Orders per status for the tabs above the list (search, payment and period filters applied). */
export type OrderStatusCounts = Record<OrderStatus | "all", number>;

export type AdminOrderList = {
  data: AdminOrderListItem[];
  meta: { total: number; page: number; perPage: number; pageCount: number; statusCounts: OrderStatusCounts };
};

export type AdminOrderLine = {
  /** Null once the product was deleted (the line keeps its snapshot). */
  productId: string | null;
  slug: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  lineTotal: number;
  /** SKU and warranty as they were when the order was placed (B10.8); null when the product had none. */
  sku?: string | null;
  warranty?: string | null;
};

/** A status change in the order's history. */
export type AdminOrderEvent = {
  id: string;
  status: OrderStatus;
  note: string | null;
  /** Staff name, or "Customer" / "System". */
  by: string;
  /** An SMS was sent to the customer for this change. */
  notified: boolean;
  createdAt: string;
};

/** Internal note: staff only, never shown to the customer. */
export type AdminOrderNote = {
  id: string;
  body: string;
  by: string;
  createdAt: string;
};

export type AdminOrder = {
  id: string;
  number: string;
  placedAt: string;
  updatedAt: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  /** The account that placed the order; null if the account was deleted. */
  customer: { id: string; name: string; phone: string; email: string | null } | null;
  /** Delivery receiver and address (snapshot). */
  address: DeliveryAddress;
  lines: AdminOrderLine[];
  subtotal: number;
  promo: { code: string; discount: number } | null;
  reward: { points: number; discount: number } | null;
  shipping: number;
  total: number;
  /** Taka received so far (B10.8): the total once paid, successful payments while partly paid, else 0. */
  amountPaid?: number;
  /** Labels as shown at checkout. */
  shippingMethod: string;
  paymentMethod: string;
  /** Customer's note from checkout. */
  note?: string;
  /** Statuses this order may move to now (empty once delivered or cancelled). */
  allowedStatuses: OrderStatus[];
  /** Oldest first. */
  events: AdminOrderEvent[];
  /** Newest first. */
  notes: AdminOrderNote[];
};

/** Result of a status, payment or note change. */
export type OrderActionResult = { ok: true; message: string } | { ok: false; message: string };

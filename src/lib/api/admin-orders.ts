import { io } from "next/cache";
import { products as seedProducts } from "@/data/products";
import { AdminApiError, adminBaseUrl, adminFetch, devOnly, jsonBody, readJson, readValidation } from "@/lib/api/admin-client";
import { DEV_ORDERING_CUSTOMERS, devCustomers } from "@/lib/api/admin-dev-customers";
import type { OrderStatus, PaymentStatus } from "@/types/account";
import type {
  AdminOrder,
  AdminOrderList,
  AdminOrderListItem,
  AdminOrderQuery,
  OrderStatusCounts,
} from "@/types/admin-order";

/*
 * Admin orders against Laravel (feature "admin", src/lib/api/config.ts). docs/backend-prompts.md B10.3.
 * Every request: Accept: application/json, Authorization: Bearer <admin token>.
 *
 *   GET  /api/admin/orders?q=&status=&payment_status=&period=today|7d|30d&sort=placed|-placed|total|-total
 *                          &page=&per_page=
 *        → { data: AdminOrderListItem[], meta: { total, page, perPage, pageCount, statusCounts } }
 *   GET  /api/admin/orders/{number}                        → { data: AdminOrder } | 404
 *   POST /api/admin/orders/{number}/status   { status, note, notify_customer } → { data: AdminOrder } | 422
 *   PUT  /api/admin/orders/{number}/payment-status { payment_status }          → { data: AdminOrder } | 422
 *   POST /api/admin/orders/{number}/notes    { body }      → 201 { data: AdminOrder } | 422
 */

export { AdminApiError };

export const ORDER_STATUSES: OrderStatus[] = ["pending", "processing", "shipped", "delivered", "cancelled"];
export const PAYMENT_STATUSES: PaymentStatus[] = ["unpaid", "partial", "paid", "refunded"];

/** Where an order may go next (Laravel decides; the mock follows the same rule). */
export function nextStatuses(status: OrderStatus): OrderStatus[] {
  switch (status) {
    case "pending":
      return ["processing", "cancelled"];
    case "processing":
      return ["shipped", "cancelled"];
    case "shipped":
      return ["delivered", "cancelled"];
    default:
      return [];
  }
}

export type OrderChange = { ok: true } | { ok: false; message: string };

const encode = encodeURIComponent;

export async function listAdminOrders(token: string, query: AdminOrderQuery): Promise<AdminOrderList> {
  if (adminBaseUrl()) {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.status) params.set("status", query.status);
    if (query.paymentStatus) params.set("payment_status", query.paymentStatus);
    if (query.period) params.set("period", query.period);
    if (query.sort) params.set("sort", query.sort);
    params.set("page", String(query.page));
    params.set("per_page", String(query.perPage));
    return readJson<AdminOrderList>(await adminFetch(token, `/api/admin/orders?${params}`), "Loading orders");
  }
  devOnly();
  await io(); // the mock reads the clock (seed dates, "today" / last 7 days)
  return devList(query);
}

export async function getAdminOrder(token: string, number: string): Promise<AdminOrder | null> {
  if (adminBaseUrl()) {
    const response = await adminFetch(token, `/api/admin/orders/${encode(number)}`);
    if (response.status === 404) return null;
    return (await readJson<{ data: AdminOrder }>(response, "Loading the order")).data;
  }
  devOnly();
  await io();
  const order = devStore().orders.get(number);
  return order ? withAllowed(order) : null;
}

async function changeResult(response: Response, field: string): Promise<OrderChange> {
  if (response.status === 404) return { ok: false, message: "This order no longer exists." };
  if (response.status === 422) {
    const { message, errors } = await readValidation(response);
    return { ok: false, message: errors[field] ?? message ?? "Please check the change and try again." };
  }
  await readJson(response, "Saving the order");
  return { ok: true };
}

/** `staffName` is only used by the development mock; Laravel takes it from the token. */
export async function changeOrderStatus(
  token: string,
  number: string,
  input: { status: OrderStatus; note: string; notify: boolean },
  staffName: string,
): Promise<OrderChange> {
  if (adminBaseUrl()) {
    const body = { status: input.status, note: input.note || null, notify_customer: input.notify };
    return changeResult(await adminFetch(token, `/api/admin/orders/${encode(number)}/status`, jsonBody("POST", body)), "status");
  }
  devOnly();
  const order = devStore().orders.get(number);
  if (!order) return { ok: false, message: "This order no longer exists." };
  if (!nextStatuses(order.status).includes(input.status)) {
    return { ok: false, message: `This order can't move from ${label(order.status)} to ${label(input.status)}.` };
  }
  const now = new Date().toISOString();
  order.status = input.status;
  order.updatedAt = now;
  order.events.push({ id: devId(), status: input.status, note: input.note || null, by: staffName, notified: input.notify, createdAt: now });
  return { ok: true };
}

/** Laravel also records the change as an internal note ("Payment status changed from Unpaid to Paid."). */
export async function setOrderPaymentStatus(
  token: string,
  number: string,
  paymentStatus: PaymentStatus,
  staffName: string,
): Promise<OrderChange> {
  if (adminBaseUrl()) {
    const body = { payment_status: paymentStatus };
    return changeResult(
      await adminFetch(token, `/api/admin/orders/${encode(number)}/payment-status`, jsonBody("PUT", body)),
      "payment_status",
    );
  }
  devOnly();
  const order = devStore().orders.get(number);
  if (!order) return { ok: false, message: "This order no longer exists." };
  if (order.paymentStatus !== paymentStatus) {
    const now = new Date().toISOString();
    const body = `Payment status changed from ${PAYMENT_LABELS[order.paymentStatus]} to ${PAYMENT_LABELS[paymentStatus]}.`;
    order.notes.unshift({ id: devId(), body, by: staffName, createdAt: now });
    order.paymentStatus = paymentStatus;
    order.updatedAt = now;
  }
  return { ok: true };
}

export async function addOrderNote(token: string, number: string, body: string, staffName: string): Promise<OrderChange> {
  if (adminBaseUrl()) {
    return changeResult(await adminFetch(token, `/api/admin/orders/${encode(number)}/notes`, jsonBody("POST", { body })), "body");
  }
  devOnly();
  const order = devStore().orders.get(number);
  if (!order) return { ok: false, message: "This order no longer exists." };
  order.notes.unshift({ id: devId(), body, by: staffName, createdAt: new Date().toISOString() });
  return { ok: true };
}

const label = (status: OrderStatus) => status.charAt(0).toUpperCase() + status.slice(1);
const PAYMENT_LABELS: Record<PaymentStatus, string> = { unpaid: "Unpaid", partial: "Partially Paid", paid: "Paid", refunded: "Refunded" };

/* ---------- Development mock ---------- */

type DevOrder = Omit<AdminOrder, "allowedStatuses">;
const DEV_STORE_VERSION = 4;
type DevStore = { version: number; orders: Map<string, DevOrder>; nextId: number };
const globalStore = globalThis as typeof globalThis & { __mmAdminOrders?: DevStore };

function devStore(): DevStore {
  if (globalStore.__mmAdminOrders?.version !== DEV_STORE_VERSION) {
    globalStore.__mmAdminOrders = seed();
  }
  return globalStore.__mmAdminOrders;
}

const devId = () => String(devStore().nextId++);
const withAllowed = (order: DevOrder): AdminOrder => ({ ...order, allowedStatuses: nextStatuses(order.status) });

const PLACES: [string, string][] = [
  ["Dhaka", "Mirpur"], ["Dhaka", "Dhanmondi"], ["Dhaka", "Uttara"], ["Chattogram", "Agrabad"], ["Sylhet", "Zindabazar"],
  ["Khulna", "Sonadanga"], ["Rajshahi", "Shaheb Bazar"], ["Gazipur", "Tongi"],
];

/** Sample orders over the last 40 days by the mock customers (admin-dev-customers), newest still pending. Deterministic. */
export function devOrders(): AdminOrder[] {
  return [...devStore().orders.values()].map(withAllowed);
}

/** About 36 sample orders over the last 40 days, newest still pending. Deterministic. */
function seed(): DevStore {
  let random = 7;
  const next = (max: number) => {
    random = (random * 9301 + 49297) % 233280;
    return Math.floor((random / 233280) * max);
  };
  const orders = new Map<string, DevOrder>();
  const now = Date.now();
  const count = 36;
  for (let i = 0; i < count; i++) {
    const number = `MM-${100101 + i}`;
    // Oldest first; the newest are a few hours old.
    const placedAt = new Date(now - (count - i) * 26 * 3600_000 + next(3600_000)).toISOString();
    const ageDays = (now - Date.parse(placedAt)) / 86_400_000;
    // c1–c20 place orders; usually delivered to themselves, sometimes to someone else.
    const account = devCustomers()[1 + next(DEV_ORDERING_CUSTOMERS)];
    const gift = next(6) === 0;
    const name = gift ? "Shirin Akhter" : account.name;
    const phone = gift ? "01911223344" : account.phone;
    const [district, area] = account.address && !gift ? [account.address.district, account.address.area] : PLACES[next(PLACES.length)];
    const lines = Array.from({ length: 1 + next(3) }, () => {
      const product = seedProducts[next(seedProducts.length)];
      const quantity = 1 + next(2);
      return {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.image,
        price: product.price,
        quantity,
        lineTotal: product.price * quantity,
        sku: product.sku ?? null,
        warranty: product.warranty ?? null,
      };
    });
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const inside = district === "Dhaka";
    const online = next(4) === 0;
    const promo = subtotal > 5000 && next(5) === 0 ? { code: "MMTECH500", discount: 500 } : null;
    const shipping = inside ? 80 : 150;

    const path: OrderStatus[] = ["pending"];
    if (next(10) === 0) path.push("cancelled");
    else if (ageDays > 6) path.push("processing", "shipped", "delivered");
    else if (ageDays > 3) path.push("processing", "shipped");
    else if (ageDays > 1.5) path.push("processing");
    const status = path[path.length - 1];
    const paymentStatus: PaymentStatus =
      status === "cancelled" ? (online ? "refunded" : "unpaid") : online || status === "delivered" ? "paid" : "unpaid";

    const events = path.map((step, index) => ({
      id: `${number}-e${index}`,
      status: step,
      note: step === "cancelled" ? "Customer asked to cancel on the phone." : null,
      by: index === 0 ? "Customer" : "Store Admin",
      notified: index > 0,
      createdAt: new Date(Date.parse(placedAt) + index * 20 * 3600_000).toISOString(),
    }));
    orders.set(number, {
      id: String(i + 1),
      number,
      placedAt,
      updatedAt: events[events.length - 1].createdAt,
      status,
      paymentStatus,
      customer: { id: account.id, name: account.name, phone: account.phone, email: account.email },
      address: { name, phone, district, area, address: `House ${1 + next(80)}, Road ${1 + next(20)}` },
      lines,
      subtotal,
      promo,
      reward: null,
      shipping,
      total: subtotal - (promo?.discount ?? 0) + shipping,
      shippingMethod: inside ? "Inside Dhaka" : "Outside Dhaka",
      paymentMethod: online ? "Online Payment" : "Cash on Delivery",
      note: next(6) === 0 ? "Please call before delivery." : undefined,
      events,
      notes: [],
    });
  }
  return { version: DEV_STORE_VERSION, orders, nextId: 1000 };
}

const dhakaDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

function devList(query: AdminOrderQuery): AdminOrderList {
  const now = Date.now();
  const terms = query.q.toLowerCase().split(/\s+/).filter(Boolean);
  const digits = query.q.replace(/\D/g, "");
  const base = [...devStore().orders.values()].filter((order) => {
    if (terms.length) {
      const haystack = `${order.number} ${order.address.name}`.toLowerCase();
      const byText = terms.every((term) => haystack.includes(term));
      const byPhone = digits.length >= 4 && order.address.phone.includes(digits);
      if (!byText && !byPhone) return false;
    }
    if (query.paymentStatus && order.paymentStatus !== query.paymentStatus) return false;
    if (query.period === "today" && dhakaDay(order.placedAt) !== dhakaDay(new Date(now).toISOString())) return false;
    if (query.period === "7d" && Date.parse(order.placedAt) < now - 7 * 86_400_000) return false;
    if (query.period === "30d" && Date.parse(order.placedAt) < now - 30 * 86_400_000) return false;
    return true;
  });

  const statusCounts = Object.fromEntries([["all", base.length], ...ORDER_STATUSES.map((s) => [s, 0])]) as OrderStatusCounts;
  base.forEach((order) => statusCounts[order.status]++);

  const filtered = query.status ? base.filter((order) => order.status === query.status) : base;
  const desc = query.sort.startsWith("-") || query.sort === "";
  const key = query.sort.replace(/^-/, "") === "total" ? "total" : "placed";
  const sorted = [...filtered].sort((a, b) => {
    const diff = key === "total" ? a.total - b.total : Date.parse(a.placedAt) - Date.parse(b.placedAt);
    return desc ? -diff : diff;
  });

  const pageCount = Math.max(1, Math.ceil(sorted.length / query.perPage));
  const page = Math.min(query.page, pageCount);
  const data: AdminOrderListItem[] = sorted.slice((page - 1) * query.perPage, page * query.perPage).map((order) => ({
    id: order.id,
    number: order.number,
    placedAt: order.placedAt,
    customerName: order.address.name,
    customerPhone: order.address.phone,
    itemCount: order.lines.reduce((sum, line) => sum + line.quantity, 0),
    total: order.total,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    status: order.status,
  }));
  return { data, meta: { total: sorted.length, page, perPage: query.perPage, pageCount, statusCounts } };
}

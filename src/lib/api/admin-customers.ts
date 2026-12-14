import { io } from "next/cache";
import { AdminApiError, adminBaseUrl, adminFetch, devOnly, jsonBody, readJson, readValidation } from "@/lib/api/admin-client";
import { devBlocks, devCustomer, devCustomers, type DevCustomer } from "@/lib/api/admin-dev-customers";
import { devOrders } from "@/lib/api/admin-orders";
import type { AdminOrder } from "@/types/admin-order";
import type {
  AdminCustomer,
  AdminCustomerList,
  AdminCustomerListItem,
  AdminCustomerQuery,
  AdminRewardEntry,
  CustomerStatusCounts,
} from "@/types/admin-customer";

/*
 * Admin customers against Laravel (feature "admin", src/lib/api/config.ts). docs/backend-prompts.md B10.4.
 * Every request: Accept: application/json, Authorization: Bearer <admin token>.
 *
 *   GET  /api/admin/customers?q=&status=active|blocked&period=today|7d|30d
 *                             &sort=joined|-joined|name|-name|orders|-orders|spent|-spent&page=&per_page=
 *        → { data: AdminCustomerListItem[], meta: { total, page, perPage, pageCount, statusCounts } }
 *   GET  /api/admin/customers/{id}            → { data: AdminCustomer } | 404
 *   POST /api/admin/customers/{id}/block      { reason } → { data: AdminCustomer } | 422 | 409
 *   POST /api/admin/customers/{id}/unblock    → { data: AdminCustomer } | 409
 */

export { AdminApiError };

export const CUSTOMER_STATUSES = ["active", "blocked"] as const;
export const BLOCK_REASON_MIN = 3;
export const BLOCK_REASON_MAX = 500;

export type CustomerChange = { ok: true } | { ok: false; message: string; field?: "reason" };

const encode = encodeURIComponent;

export async function listAdminCustomers(token: string, query: AdminCustomerQuery): Promise<AdminCustomerList> {
  if (adminBaseUrl()) {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.status) params.set("status", query.status);
    if (query.period) params.set("period", query.period);
    if (query.sort) params.set("sort", query.sort);
    params.set("page", String(query.page));
    params.set("per_page", String(query.perPage));
    return readJson<AdminCustomerList>(await adminFetch(token, `/api/admin/customers?${params}`), "Loading customers");
  }
  devOnly();
  await io(); // the mock reads the clock ("joined today / last 7 days")
  return devList(query);
}

export async function getAdminCustomer(token: string, id: string): Promise<AdminCustomer | null> {
  if (adminBaseUrl()) {
    const response = await adminFetch(token, `/api/admin/customers/${encode(id)}`);
    if (response.status === 404) return null;
    return (await readJson<{ data: AdminCustomer }>(response, "Loading the customer")).data;
  }
  devOnly();
  await io();
  const customer = devCustomer(id);
  return customer ? devDetail(customer) : null;
}

async function changeResult(response: Response): Promise<CustomerChange> {
  if (response.status === 404) return { ok: false, message: "This customer no longer exists." };
  if (response.status === 409) {
    const { message } = await readValidation(response);
    return { ok: false, message: message ?? "This customer's status has already changed. Reload the page." };
  }
  if (response.status === 422) {
    const { message, errors } = await readValidation(response);
    return errors.reason
      ? { ok: false, message: errors.reason, field: "reason" }
      : { ok: false, message: message ?? "Please check the change and try again." };
  }
  await readJson(response, "Saving the customer");
  return { ok: true };
}

/**
 * Blocks the account: Laravel signs it out everywhere and refuses its login,
 * password reset and new orders. `staffName` is only used by the development mock.
 */
export async function blockCustomer(token: string, id: string, reason: string, staffName: string): Promise<CustomerChange> {
  if (adminBaseUrl()) {
    return changeResult(await adminFetch(token, `/api/admin/customers/${encode(id)}/block`, jsonBody("POST", { reason })));
  }
  devOnly();
  if (!devCustomer(id)) return { ok: false, message: "This customer no longer exists." };
  if (devBlocks().has(id)) return { ok: false, message: "This customer is already blocked." };
  devBlocks().set(id, { reason, by: staffName, at: new Date().toISOString() });
  return { ok: true };
}

export async function unblockCustomer(token: string, id: string): Promise<CustomerChange> {
  if (adminBaseUrl()) {
    return changeResult(await adminFetch(token, `/api/admin/customers/${encode(id)}/unblock`, { method: "POST" }));
  }
  devOnly();
  if (!devCustomer(id)) return { ok: false, message: "This customer no longer exists." };
  if (!devBlocks().delete(id)) return { ok: false, message: "This customer isn't blocked." };
  return { ok: true };
}

/* ---------- Development mock ---------- */

function ordersOf(id: string): AdminOrder[] {
  return devOrders()
    .filter((order) => order.customer?.id === id)
    .sort((a, b) => Date.parse(b.placedAt) - Date.parse(a.placedAt));
}

function statsOf(orders: AdminOrder[]) {
  const kept = orders.filter((order) => order.status !== "cancelled");
  const totalSpent = kept.reduce((sum, order) => sum + order.total, 0);
  return {
    orderCount: orders.length,
    totalSpent,
    averageOrder: kept.length ? Math.round(totalSpent / kept.length) : 0,
    lastOrderAt: orders[0]?.placedAt ?? null,
  };
}

/** A welcome bonus for every third customer, and points used on one of their orders. */
function rewardsOf(customer: DevCustomer, orders: AdminOrder[]): AdminRewardEntry[] {
  const index = customer.id === "demo" ? 0 : Number(customer.id.slice(1));
  if (index % 3 !== 1) return [];
  const entries: AdminRewardEntry[] = [
    { id: `${customer.id}-r1`, points: 200, reason: "Welcome bonus", createdAt: customer.joinedAt },
  ];
  const used = orders.find((order) => order.status !== "cancelled");
  if (used) {
    entries.unshift({ id: `${customer.id}-r2`, points: -50, reason: `Used on order ${used.number}`, createdAt: used.placedAt });
  }
  return entries;
}

function devDetail(customer: DevCustomer): AdminCustomer {
  const orders = ordersOf(customer.id);
  const rewardHistory = rewardsOf(customer, orders);
  const block = devBlocks().get(customer.id) ?? null;
  return {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    joinedAt: customer.joinedAt,
    status: block ? "blocked" : "active",
    block,
    address: customer.address,
    stats: statsOf(orders),
    rewardPoints: rewardHistory.reduce((sum, entry) => sum + entry.points, 0),
    recentOrders: orders.slice(0, 10).map((order) => ({
      number: order.number,
      placedAt: order.placedAt,
      itemCount: order.lines.reduce((sum, line) => sum + line.quantity, 0),
      total: order.total,
      paymentStatus: order.paymentStatus,
      status: order.status,
    })),
    rewardHistory: rewardHistory.slice(0, 10),
  };
}

const dhakaDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });

function devList(query: AdminCustomerQuery): AdminCustomerList {
  const now = Date.now();
  const terms = query.q.toLowerCase().split(/\s+/).filter(Boolean);
  const digits = query.q.replace(/\D/g, "");
  const rows: AdminCustomerListItem[] = devCustomers().map((customer) => {
    const stats = statsOf(ordersOf(customer.id));
    return {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      orderCount: stats.orderCount,
      totalSpent: stats.totalSpent,
      joinedAt: customer.joinedAt,
      lastOrderAt: stats.lastOrderAt,
      status: devBlocks().has(customer.id) ? "blocked" : "active",
    };
  });

  const base = rows.filter((row) => {
    if (terms.length) {
      const haystack = `${row.name} ${row.email ?? ""}`.toLowerCase();
      const byText = terms.every((term) => haystack.includes(term));
      const byPhone = digits.length >= 4 && (row.phone ?? "").includes(digits);
      if (!byText && !byPhone) return false;
    }
    if (query.period === "today" && dhakaDay(row.joinedAt) !== dhakaDay(new Date(now).toISOString())) return false;
    if (query.period === "7d" && Date.parse(row.joinedAt) < now - 7 * 86_400_000) return false;
    if (query.period === "30d" && Date.parse(row.joinedAt) < now - 30 * 86_400_000) return false;
    return true;
  });

  const statusCounts: CustomerStatusCounts = { all: base.length, active: 0, blocked: 0 };
  base.forEach((row) => statusCounts[row.status]++);

  const filtered = query.status ? base.filter((row) => row.status === query.status) : base;
  const desc = query.sort.startsWith("-") || query.sort === "";
  const key = query.sort.replace(/^-/, "") || "joined";
  const sorted = [...filtered].sort((a, b) => {
    const diff =
      key === "name"
        ? a.name.localeCompare(b.name)
        : key === "orders"
          ? a.orderCount - b.orderCount
          : key === "spent"
            ? a.totalSpent - b.totalSpent
            : Date.parse(a.joinedAt) - Date.parse(b.joinedAt);
    return desc ? -diff : diff;
  });

  const pageCount = Math.max(1, Math.ceil(sorted.length / query.perPage));
  const page = Math.min(query.page, pageCount);
  const data = sorted.slice((page - 1) * query.perPage, page * query.perPage);
  return { data, meta: { total: sorted.length, page, perPage: query.perPage, pageCount, statusCounts } };
}

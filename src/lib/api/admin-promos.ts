import { io } from "next/cache";
import { AdminApiError, adminBaseUrl, adminFetch, devOnly, jsonBody, readJson, readValidation } from "@/lib/api/admin-client";
import { addDevPromo, deleteDevPromo, devPromos, promoStatus, type DevPromo } from "@/lib/api/dev-checkout";
import type {
  AdminPromoCode,
  AdminPromoList,
  AdminPromoQuery,
  PromoCodeInput,
  PromoStatusCounts,
} from "@/types/admin-promo";

/*
 * Admin promo codes against Laravel (feature "admin", src/lib/api/config.ts). docs/backend-prompts.md B10.5.
 * Every request: Accept: application/json, Authorization: Bearer <admin token>.
 *
 *   GET    /api/admin/promo-codes?q=&status=active|scheduled|ended|off&sort=created|-created|code|-code|used|-used
 *                                 &page=&per_page=
 *          → { data: AdminPromoCode[], meta: { total, page, perPage, pageCount, statusCounts } }
 *   GET    /api/admin/promo-codes/{id}  → { data: AdminPromoCode } | 404
 *   POST   /api/admin/promo-codes       { code, label, type, amount, percent, max_discount, min_subtotal,
 *                                         starts_at, ends_at, usage_limit, per_customer_limit, is_active }
 *          → 201 { data } | 422
 *   PUT    /api/admin/promo-codes/{id}  (same body) → { data } | 404 | 422
 *   PATCH  /api/admin/promo-codes/{id}  { is_active } → { data } | 404
 *   DELETE /api/admin/promo-codes/{id}  → 204 | 404 | 409 (the code is on orders)
 */

export { AdminApiError };

export const PROMO_STATUS_FILTERS = ["active", "scheduled", "ended", "off"] as const;
export const PROMO_SORTS = ["created", "-created", "code", "-code", "used", "-used"] as const;

export const NOT_FOUND = "This promo code no longer exists.";
export const CODE_TAKEN = "This code already exists.";
export const CODE_LOCKED = "This code is on orders already, so it can't be changed. Turn it off and add a new code instead.";
export const DELETE_LOCKED = "This code is on orders, so it can't be deleted. Turn it off instead.";

export type PromoSaveResult =
  | { ok: true; data: AdminPromoCode }
  | { ok: false; message?: string; errors: Record<string, string> };

export type PromoChange = { ok: true } | { ok: false; message: string };

const encode = encodeURIComponent;

const toWire = (input: PromoCodeInput) => ({
  code: input.code,
  label: input.label,
  type: input.type,
  amount: input.amount,
  percent: input.percent,
  max_discount: input.maxDiscount,
  min_subtotal: input.minSubtotal,
  starts_at: input.startsAt,
  ends_at: input.endsAt,
  usage_limit: input.usageLimit,
  per_customer_limit: input.perCustomerLimit,
  is_active: input.isActive,
});

export async function listAdminPromos(token: string, query: AdminPromoQuery): Promise<AdminPromoList> {
  if (adminBaseUrl()) {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.status) params.set("status", query.status);
    if (query.sort) params.set("sort", query.sort);
    params.set("page", String(query.page));
    params.set("per_page", String(query.perPage));
    return readJson<AdminPromoList>(await adminFetch(token, `/api/admin/promo-codes?${params}`), "Loading promo codes");
  }
  devOnly();
  await io(); // the mock reads the clock (status depends on the dates)
  return devList(query, Date.now());
}

export async function getAdminPromo(token: string, id: string): Promise<AdminPromoCode | null> {
  if (adminBaseUrl()) {
    const response = await adminFetch(token, `/api/admin/promo-codes/${encode(id)}`);
    if (response.status === 404) return null;
    return (await readJson<{ data: AdminPromoCode }>(response, "Loading the promo code")).data;
  }
  devOnly();
  await io();
  const found = devPromos().find((item) => item.id === id);
  return found ? withStatus(found, Date.now()) : null;
}

/** Create (id null) or update a promo code. */
export async function saveAdminPromo(token: string, id: string | null, input: PromoCodeInput): Promise<PromoSaveResult> {
  if (adminBaseUrl()) {
    const response = await adminFetch(
      token,
      id ? `/api/admin/promo-codes/${encode(id)}` : "/api/admin/promo-codes",
      jsonBody(id ? "PUT" : "POST", toWire(input)),
    );
    if (response.status === 404) return { ok: false, message: NOT_FOUND, errors: {} };
    if (response.status === 422) return { ok: false, ...(await readValidation(response)) };
    return { ok: true, data: (await readJson<{ data: AdminPromoCode }>(response, "Saving the promo code")).data };
  }
  devOnly();
  await io();
  return devSave(id, input, Date.now());
}

export async function setAdminPromoActive(token: string, id: string, isActive: boolean): Promise<PromoChange> {
  if (adminBaseUrl()) {
    const response = await adminFetch(token, `/api/admin/promo-codes/${encode(id)}`, jsonBody("PATCH", { is_active: isActive }));
    if (response.status === 404) return { ok: false, message: NOT_FOUND };
    await readJson(response, "Saving the promo code");
    return { ok: true };
  }
  devOnly();
  const found = devPromos().find((item) => item.id === id);
  if (!found) return { ok: false, message: NOT_FOUND };
  found.isActive = isActive;
  found.updatedAt = new Date().toISOString();
  return { ok: true };
}

export async function deleteAdminPromo(token: string, id: string): Promise<PromoChange> {
  if (adminBaseUrl()) {
    const response = await adminFetch(token, `/api/admin/promo-codes/${encode(id)}`, { method: "DELETE" });
    if (response.status === 404) return { ok: false, message: NOT_FOUND };
    if (response.status === 409) {
      const { message } = await readValidation(response);
      return { ok: false, message: message ?? DELETE_LOCKED };
    }
    if (!response.ok) throw new AdminApiError(`Deleting the promo code failed with status ${response.status}`);
    return { ok: true };
  }
  devOnly();
  const found = devPromos().find((item) => item.id === id);
  if (!found) return { ok: false, message: NOT_FOUND };
  if (found.orderCount > 0) return { ok: false, message: DELETE_LOCKED };
  deleteDevPromo(id);
  return { ok: true };
}

/* ---------- Development mock ---------- */

const withStatus = (promo: DevPromo, now: number): AdminPromoCode => ({ ...promo, status: promoStatus(promo, now) });

function devSave(id: string | null, input: PromoCodeInput, now: number): PromoSaveResult {
  const existing = id ? devPromos().find((item) => item.id === id) : undefined;
  if (id && !existing) return { ok: false, message: NOT_FOUND, errors: {} };
  const errors: Record<string, string> = {};
  if (devPromos().some((item) => item.code === input.code && item.id !== id)) errors.code = CODE_TAKEN;
  if (existing && existing.orderCount > 0 && existing.code !== input.code) errors.code = CODE_LOCKED;
  if (existing && input.usageLimit !== null && input.usageLimit < existing.usedCount) {
    errors.usage_limit = `Already used ${existing.usedCount} times. Set ${existing.usedCount} or more, or leave it empty.`;
  }
  if (Object.keys(errors).length) return { ok: false, message: "Please fix the highlighted fields.", errors };

  const stamp = new Date(now).toISOString();
  if (existing) {
    Object.assign(existing, input, { updatedAt: stamp });
    return { ok: true, data: withStatus(existing, now) };
  }
  const created = addDevPromo({
    ...input,
    usedCount: 0,
    discountGiven: 0,
    orderCount: 0,
    lastUsedAt: null,
    createdAt: stamp,
    updatedAt: stamp,
  });
  return { ok: true, data: withStatus(created, now) };
}

const statusGroup = (status: AdminPromoCode["status"]) => (status === "expired" || status === "used_up" ? "ended" : status);

function devList(query: AdminPromoQuery, now: number): AdminPromoList {
  const q = query.q.toLowerCase();
  const base = devPromos()
    .map((item) => withStatus(item, now))
    .filter((item) => !q || item.code.toLowerCase().includes(q) || item.label.toLowerCase().includes(q));

  const statusCounts: PromoStatusCounts = { all: base.length, active: 0, scheduled: 0, ended: 0, off: 0 };
  base.forEach((item) => statusCounts[statusGroup(item.status)]++);

  const filtered = query.status ? base.filter((item) => statusGroup(item.status) === query.status) : base;
  const desc = query.sort.startsWith("-") || query.sort === "";
  const key = query.sort.replace(/^-/, "") || "created";
  const sorted = [...filtered].sort((a, b) => {
    const diff =
      key === "code"
        ? a.code.localeCompare(b.code)
        : key === "used"
          ? a.usedCount - b.usedCount
          : Date.parse(a.createdAt) - Date.parse(b.createdAt);
    // Ties: newest first.
    return (desc ? -diff : diff) || Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });

  const pageCount = Math.max(1, Math.ceil(sorted.length / query.perPage));
  const page = Math.min(query.page, pageCount);
  const data = sorted.slice((page - 1) * query.perPage, page * query.perPage);
  return { data, meta: { total: sorted.length, page, perPage: query.perPage, pageCount, statusCounts } };
}

/*
 * Admin promo codes (docs/backend-prompts.md B10.5). Customers enter the code at
 * checkout; Laravel's cart quote (B5) applies it.
 */

export type PromoType = "fixed" | "percent";

/**
 * Worked out by the server when the code is read:
 * off (turned off) → expired (end date passed) → used_up (total limit reached) → scheduled (not started) → active.
 */
export type PromoStatus = "active" | "scheduled" | "expired" | "used_up" | "off";

/** Status tabs on the list; "ended" = expired or used_up. */
export type PromoStatusFilter = "active" | "scheduled" | "ended" | "off";

export type AdminPromoQuery = {
  q: string;
  status: "" | PromoStatusFilter;
  /** created | -created | code | -code | used | -used ("" = -created). */
  sort: string;
  page: number;
  perPage: number;
};

export type AdminPromoCode = {
  id: string;
  /** Upper-case, A–Z 0–9 and dashes. */
  code: string;
  /** Shown to the customer when the code is applied, e.g. "৳500 off orders over ৳5,000". */
  label: string;
  type: PromoType;
  /** Taka off (fixed codes); null for percent codes. */
  amount: number | null;
  /** 1–100 (percent codes); null for fixed codes. */
  percent: number | null;
  /** Most Taka a percent code takes off; null = no cap (always null for fixed codes). */
  maxDiscount: number | null;
  /** Smallest cart subtotal the code works on (0 = any). */
  minSubtotal: number;
  /** ISO 8601; null = from now on. */
  startsAt: string | null;
  /** ISO 8601; null = no end. */
  endsAt: string | null;
  /** Total orders allowed; null = unlimited. */
  usageLimit: number | null;
  /** Orders allowed per customer; null = unlimited. */
  perCustomerLimit: number | null;
  isActive: boolean;
  status: PromoStatus;
  /** Orders using the code that aren't cancelled (what usageLimit counts). */
  usedCount: number;
  /** Taka taken off by those orders. */
  discountGiven: number;
  /** Orders of any status with this code. Above 0 the code can't be renamed or deleted. */
  orderCount: number;
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PromoStatusCounts = { all: number; active: number; scheduled: number; ended: number; off: number };

export type AdminPromoList = {
  data: AdminPromoCode[];
  meta: { total: number; page: number; perPage: number; pageCount: number; statusCounts: PromoStatusCounts };
};

/** What the add / edit form sends (camelCase here; snake_case on the wire). */
export type PromoCodeInput = {
  code: string;
  label: string;
  type: PromoType;
  amount: number | null;
  percent: number | null;
  maxDiscount: number | null;
  minSubtotal: number;
  startsAt: string | null;
  endsAt: string | null;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  isActive: boolean;
};

export type PromoFormState = {
  /** Field errors keyed by request key (code, label, amount, percent, max_discount, …). */
  errors?: Record<string, string>;
  message?: string;
  savedAt?: number;
};

export type PromoActionResult = { ok: boolean; message: string };

import { formatBdt } from "@/lib/format";
import type { PromoCodeInput, PromoType } from "@/types/admin-promo";

/*
 * Promo code form → PromoCodeInput. Same rules and messages as Laravel (B10.5), so most
 * mistakes are caught before the request; Laravel still checks everything.
 * Date fields are <input type="datetime-local"> values in Bangladesh time (UTC+6, no DST).
 * Client-safe: no server imports.
 */

export const PROMO_CODE_PATTERN = /^[A-Z0-9-]{3,40}$/;
export const PROMO_LABEL_MAX = 120;
/** Upper bound for Taka amounts and counts (amount, max discount, minimum order, limits). */
export const PROMO_TAKA_MAX = 1_000_000;

const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** "2026-12-31T23:59" (Dhaka) → "2026-12-31T23:59:00+06:00"; "" → null; undefined when invalid. */
export function fromDhakaInput(value: string): string | null | undefined {
  if (!value) return null;
  const match = LOCAL_DATE_TIME.exec(value);
  if (!match) return undefined;
  const iso = `${value}:00+06:00`;
  return Number.isNaN(Date.parse(iso)) ? undefined : iso;
}

/** ISO date-time → datetime-local value in Dhaka time. */
export function toDhakaInput(iso: string | null): string {
  if (!iso) return "";
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return "";
  return new Date(time + 6 * 3_600_000).toISOString().slice(0, 16);
}

type Parsed = { ok: true; input: PromoCodeInput } | { ok: false; errors: Record<string, string> };

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

/** Whole number in min..max; "" → null; NaN when not a whole number in range. */
function whole(value: string, min: number, max: number): number | null {
  if (value === "") return null;
  const cleaned = value.replace(/,/g, "");
  if (!/^\d+$/.test(cleaned)) return NaN;
  const n = Number(cleaned);
  return n >= min && n <= max ? n : NaN;
}

export function parsePromoForm(form: FormData): Parsed {
  const errors: Record<string, string> = {};
  const code = text(form, "code").toUpperCase();
  const label = text(form, "label");
  const type: PromoType = text(form, "type") === "percent" ? "percent" : "fixed";

  if (!PROMO_CODE_PATTERN.test(code)) errors.code = "Use 3–40 letters, numbers or dashes, with no spaces.";
  if (!label) errors.label = "Write what the code gives, e.g. ৳500 off orders over ৳5,000.";
  else if (label.length > PROMO_LABEL_MAX) errors.label = `Keep it to ${PROMO_LABEL_MAX} characters or fewer.`;

  let amount: number | null = null;
  let percent: number | null = null;
  let maxDiscount: number | null = null;
  if (type === "fixed") {
    amount = whole(text(form, "amount"), 1, PROMO_TAKA_MAX);
    if (amount === null || Number.isNaN(amount)) errors.amount = "Enter how many Taka to take off.";
  } else {
    percent = whole(text(form, "percent"), 1, 100);
    if (percent === null || Number.isNaN(percent)) errors.percent = "Enter a percentage from 1 to 100.";
    maxDiscount = whole(text(form, "max_discount"), 1, PROMO_TAKA_MAX);
    if (Number.isNaN(maxDiscount)) errors.max_discount = "Enter the most Taka it can take off, or leave it empty.";
  }

  const minSubtotal = whole(text(form, "min_subtotal"), 0, PROMO_TAKA_MAX);
  if (Number.isNaN(minSubtotal)) errors.min_subtotal = "Enter the smallest order in Taka, or leave it empty.";

  const startsAt = fromDhakaInput(text(form, "starts_at"));
  const endsAt = fromDhakaInput(text(form, "ends_at"));
  if (startsAt === undefined) errors.starts_at = "Enter a valid date and time.";
  if (endsAt === undefined) errors.ends_at = "Enter a valid date and time.";
  else if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) errors.ends_at = "The end must be after the start.";

  const usageLimit = whole(text(form, "usage_limit"), 1, PROMO_TAKA_MAX);
  if (Number.isNaN(usageLimit)) errors.usage_limit = "Enter a whole number of 1 or more, or leave it empty.";
  const perCustomerLimit = whole(text(form, "per_customer_limit"), 1, PROMO_TAKA_MAX);
  if (Number.isNaN(perCustomerLimit)) errors.per_customer_limit = "Enter a whole number of 1 or more, or leave it empty.";
  else if (perCustomerLimit !== null && usageLimit !== null && !Number.isNaN(usageLimit) && perCustomerLimit > usageLimit) {
    errors.per_customer_limit = "This can't be more than the total uses.";
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    input: {
      code,
      label,
      type,
      amount,
      percent,
      maxDiscount,
      minSubtotal: minSubtotal ?? 0,
      startsAt: startsAt ?? null,
      endsAt: endsAt ?? null,
      usageLimit,
      perCustomerLimit,
      isActive: form.get("is_active") === "1",
    },
  };
}

/** "৳500 off" / "5% off, up to ৳3,000" for the list and the summary card. */
export function describeDiscount(promo: Pick<PromoCodeInput, "type" | "amount" | "percent" | "maxDiscount">): string {
  if (promo.type === "fixed") return `${formatBdt(promo.amount ?? 0)} off`;
  return `${promo.percent ?? 0}% off${promo.maxDiscount ? `, up to ${formatBdt(promo.maxDiscount)}` : ""}`;
}

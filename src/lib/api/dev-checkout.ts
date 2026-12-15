import { paymentMethods, promoRules, shippingMethods } from "@/data/checkout";
import type { AdminPromoCode, PromoStatus } from "@/types/admin-promo";
import { DEFAULT_STORE_DETAILS } from "@/lib/invoice";
import type { AdminPaymentMethod, AdminShippingMethod } from "@/types/admin-settings";
import type { StoreDetails } from "@/types/invoice";

/*
 * Development mock of Laravel's checkout settings: promo codes, delivery and payment
 * methods. The admin screens (feature "admin" off) change it and the store's mock
 * checkout (feature "cart" off) reads it, so a change shows up on both sides.
 * Kept on globalThis so it survives hot reloads; restarting the dev server resets it.
 */

export type DevPromo = Omit<AdminPromoCode, "status">;

type Store = {
  version: number;
  promos: DevPromo[];
  nextPromoId: number;
  shipping: AdminShippingMethod[];
  payment: AdminPaymentMethod[];
  storeDetails: StoreDetails;
};

const STORE_VERSION = 2;
const globalStore = globalThis as typeof globalThis & { __mmDevCheckout?: Store };

const promo = (id: number, fields: Partial<DevPromo> & Pick<DevPromo, "code" | "label" | "type">): DevPromo => ({
  id: String(id),
  amount: null,
  percent: null,
  maxDiscount: null,
  minSubtotal: 0,
  startsAt: null,
  endsAt: null,
  usageLimit: null,
  perCustomerLimit: null,
  isActive: true,
  usedCount: 0,
  discountGiven: 0,
  orderCount: 0,
  lastUsedAt: null,
  createdAt: "2026-12-13T10:00:00+06:00",
  updatedAt: "2026-12-13T10:00:00+06:00",
  ...fields,
});

function seed(): DevPromo[] {
  // The two codes the store mock always had (src/data/checkout.ts), then a few to fill every status.
  const fromRules = promoRules.map((rule, i) =>
    promo(i + 1, {
      code: rule.code,
      label: rule.label,
      type: rule.type,
      minSubtotal: rule.minSubtotal,
      ...(rule.type === "fixed"
        ? { amount: rule.amount, usedCount: 14, discountGiven: 7000, orderCount: 15, lastUsedAt: "2026-12-14T18:20:00+06:00" }
        : {
            percent: rule.percent,
            maxDiscount: rule.maxDiscount,
            usageLimit: 200,
            perCustomerLimit: 1,
            usedCount: 37,
            discountGiven: 41_250,
            orderCount: 39,
            lastUsedAt: "2026-12-15T09:05:00+06:00",
          }),
    }),
  );
  return [
    ...fromRules,
    promo(3, {
      code: "WINTER10",
      label: "10% off orders over ৳10,000 (up to ৳2,000)",
      type: "percent",
      percent: 10,
      maxDiscount: 2000,
      minSubtotal: 10_000,
      startsAt: "2026-12-01T00:00:00+06:00",
      endsAt: "2026-12-31T23:59:00+06:00",
      usedCount: 8,
      discountGiven: 14_600,
      orderCount: 8,
      lastUsedAt: "2026-12-12T21:40:00+06:00",
      createdAt: "2026-11-28T12:00:00+06:00",
    }),
    promo(4, {
      code: "NEWYEAR27",
      label: "৳1,000 off orders over ৳20,000",
      type: "fixed",
      amount: 1000,
      minSubtotal: 20_000,
      startsAt: "2027-01-01T00:00:00+06:00",
      endsAt: "2027-01-07T23:59:00+06:00",
      usageLimit: 100,
      perCustomerLimit: 1,
      createdAt: "2026-12-14T16:30:00+06:00",
    }),
    promo(5, {
      code: "EID2026",
      label: "8% off for Eid (up to ৳2,500)",
      type: "percent",
      percent: 8,
      maxDiscount: 2500,
      minSubtotal: 5000,
      startsAt: "2026-06-10T00:00:00+06:00",
      endsAt: "2026-06-20T23:59:00+06:00",
      usedCount: 88,
      discountGiven: 152_300,
      orderCount: 91,
      lastUsedAt: "2026-06-20T22:51:00+06:00",
      createdAt: "2026-06-05T11:00:00+06:00",
    }),
    promo(6, {
      code: "GAMER300",
      label: "৳300 off for gamers",
      type: "fixed",
      amount: 300,
      minSubtotal: 3000,
      usageLimit: 50,
      perCustomerLimit: 1,
      usedCount: 50,
      discountGiven: 15_000,
      orderCount: 52,
      lastUsedAt: "2026-12-10T14:12:00+06:00",
      createdAt: "2026-11-01T10:00:00+06:00",
    }),
    promo(7, {
      code: "STUDENT200",
      label: "৳200 off for students",
      type: "fixed",
      amount: 200,
      minSubtotal: 2000,
      isActive: false,
      createdAt: "2026-12-02T15:00:00+06:00",
    }),
  ];
}

function store(): Store {
  if (globalStore.__mmDevCheckout?.version !== STORE_VERSION) {
    const promos = seed();
    globalStore.__mmDevCheckout = {
      version: STORE_VERSION,
      promos,
      nextPromoId: promos.length + 1,
      shipping: shippingMethods.map((method) => ({ ...method, isActive: true })),
      payment: paymentMethods.map((method) => ({ ...method, isActive: true })),
      storeDetails: { ...DEFAULT_STORE_DETAILS },
    };
  }
  return globalStore.__mmDevCheckout;
}

export const devPromos = () => store().promos;
export const devShippingMethods = () => store().shipping;
export const devPaymentMethods = () => store().payment;

export const devStoreDetails = () => store().storeDetails;

export function setDevStoreDetails(details: StoreDetails): void {
  store().storeDetails = details;
}

export function setDevShippingMethods(methods: AdminShippingMethod[]): void {
  store().shipping = methods;
}

export function setDevPaymentMethods(methods: AdminPaymentMethod[]): void {
  store().payment = methods;
}

export function addDevPromo(fields: Omit<DevPromo, "id">): DevPromo {
  const s = store();
  const created = { ...fields, id: String(s.nextPromoId++) };
  s.promos.unshift(created);
  return created;
}

export function deleteDevPromo(id: string): void {
  const s = store();
  s.promos = s.promos.filter((item) => item.id !== id);
}

/** Same order of checks as Laravel's PromoCode (B5 / B10.5). */
export function promoStatus(promo: DevPromo, now: number): PromoStatus {
  if (!promo.isActive) return "off";
  if (promo.endsAt && Date.parse(promo.endsAt) <= now) return "expired";
  if (promo.usageLimit !== null && promo.usedCount >= promo.usageLimit) return "used_up";
  if (promo.startsAt && Date.parse(promo.startsAt) > now) return "scheduled";
  return "active";
}

/** The discount a code gives on a subtotal; never more than the subtotal. */
export function promoDiscount(promo: DevPromo, subtotal: number): number {
  const amount =
    promo.type === "fixed"
      ? (promo.amount ?? 0)
      : Math.min(promo.maxDiscount ?? Infinity, Math.round((subtotal * (promo.percent ?? 0)) / 100));
  return Math.max(0, Math.min(amount, subtotal));
}

/** Counts an order placed with the code (store mock). */
export function recordDevPromoUse(code: string, discount: number): void {
  const used = store().promos.find((item) => item.code === code);
  if (used) {
    used.usedCount++;
    used.orderCount++;
    used.discountGiven += discount;
    used.lastUsedAt = new Date().toISOString();
  }
}

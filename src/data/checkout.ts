import type { PaymentMethod, ShippingMethod } from "@/types/cart";

/*
 * Mock checkout settings. PLACEHOLDER VALUES: Laravel should own promo
 * codes, delivery fees and payment methods, e.g.
 *   GET /api/checkout/options → { shipping_methods, payment_methods }
 * and validate promo codes inside POST /api/cart/quote.
 * Seed data: Laravel's CheckoutSeeder (B5) and the dev mock in src/lib/api/dev-checkout.ts start from these.
 */

export type PromoRule = {
  code: string;
  label: string;
  /** Minimum cart subtotal (৳). */
  minSubtotal: number;
} & ({ type: "fixed"; amount: number } | { type: "percent"; percent: number; maxDiscount: number });

export const promoRules: PromoRule[] = [
  { code: "MMTECH500", label: "৳500 off orders over ৳5,000", type: "fixed", amount: 500, minSubtotal: 5000 },
  { code: "SAVE5", label: "5% off (up to ৳3,000)", type: "percent", percent: 5, maxDiscount: 3000, minSubtotal: 1000 },
];

export const shippingMethods: ShippingMethod[] = [
  { id: "inside-dhaka", label: "Inside Dhaka", fee: 80, eta: "1–2 working days" },
  { id: "outside-dhaka", label: "Outside Dhaka", fee: 150, eta: "3–5 working days" },
  { id: "pickup", label: "Store Pickup", fee: 0, eta: "Collect from our store" },
];

export const paymentMethods: PaymentMethod[] = [
  { id: "cod", label: "Cash on Delivery", description: "Pay in cash when you receive your order." },
  { id: "online", label: "Online Payment", description: "bKash, Nagad, Rocket or card via secure payment gateway." },
];

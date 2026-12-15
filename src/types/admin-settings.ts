/*
 * Admin store settings (docs/backend-prompts.md B10.5): the delivery and payment
 * methods checkout offers (GET /api/checkout/options lists the ones turned on,
 * in this order).
 */

export type AdminShippingMethod = {
  /** Slug made by the server from the first label, e.g. "inside-dhaka"; never changes. */
  id: string;
  label: string;
  /** Taka; 0 = free. */
  fee: number;
  /** e.g. "1–2 working days". */
  eta: string;
  isActive: boolean;
};

export type AdminPaymentMethod = {
  /** Fixed ids the checkout code knows: "cod", "online". */
  id: string;
  label: string;
  description: string;
  isActive: boolean;
};

export type AdminStoreSettings = {
  /** In checkout order. */
  shippingMethods: AdminShippingMethod[];
  paymentMethods: AdminPaymentMethod[];
};

/** A delivery method row as saved; id null = new. */
export type ShippingMethodInput = { id: string | null; label: string; fee: number; eta: string; isActive: boolean };

export type PaymentMethodInput = { id: string; label: string; description: string; isActive: boolean };

export type SettingsSaveResult =
  | { ok: true; settings: AdminStoreSettings }
  | {
      ok: false;
      message: string;
      /** Row errors keyed "{index}.{field}" (e.g. "0.label"), plus "methods" for the whole list. */
      errors: Record<string, string>;
    };

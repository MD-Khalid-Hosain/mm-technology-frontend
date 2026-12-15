"use server";

import { updateTag } from "next/cache";
import {
  INVOICE_NOTE_MAX,
  MAX_SHIPPING_METHODS,
  METHOD_DESCRIPTION_MAX,
  METHOD_ETA_MAX,
  METHOD_LABEL_MAX,
  NO_PAYMENT_ON,
  NO_SHIPPING_ON,
  SHIPPING_FEE_MAX,
  STORE_ADDRESS_MAX,
  STORE_NAME_MAX,
  STORE_PHONE_PATTERN,
  STORE_TRADE_LICENCE_MAX,
} from "@/lib/admin-settings-fields";
import { requireAdmin } from "@/lib/api/admin-auth";
import { AdminApiError, savePaymentMethods, saveShippingMethods, saveStoreDetails } from "@/lib/api/admin-settings";
import { CHECKOUT_CACHE_TAG, STORE_DETAILS_CACHE_TAG } from "@/lib/api/cache-tags";
import type { StoreDetails } from "@/types/invoice";
import type { PaymentMethodInput, SettingsSaveResult, ShippingMethodInput } from "@/types/admin-settings";

const UNAVAILABLE = "Could not reach the server. Nothing was saved; please try again.";
const FIX_FIELDS = "Please fix the highlighted fields.";

const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const isId = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9-]{1,40}$/.test(value);

type Checked<T> = { ok: true; methods: T[] } | { ok: false; errors: Record<string, string> };

function checkShipping(raw: unknown): Checked<ShippingMethodInput> {
  if (!Array.isArray(raw) || raw.length === 0) return { ok: false, errors: { methods: "Add at least one delivery method." } };
  if (raw.length > MAX_SHIPPING_METHODS) return { ok: false, errors: { methods: `Keep it to ${MAX_SHIPPING_METHODS} delivery methods or fewer.` } };
  const errors: Record<string, string> = {};
  const seen = new Map<string, number>();
  const methods = raw.map((row, i): ShippingMethodInput => {
    const label = str(row?.label);
    const eta = str(row?.eta);
    // Sent as text so an empty box is refused rather than read as free.
    const feeText = String(row?.fee ?? "").replace(/,/g, "").trim();
    const fee = /^\d+$/.test(feeText) ? Number(feeText) : NaN;
    if (!label) errors[`${i}.label`] = "Enter a name.";
    else if (label.length > METHOD_LABEL_MAX) errors[`${i}.label`] = `Keep it to ${METHOD_LABEL_MAX} characters or fewer.`;
    else if (seen.has(label.toLowerCase())) errors[`${i}.label`] = "Two delivery methods have this name.";
    seen.set(label.toLowerCase(), i);
    if (!Number.isInteger(fee) || fee < 0 || fee > SHIPPING_FEE_MAX) errors[`${i}.fee`] = "Enter the fee in Taka (0 for free).";
    if (!eta) errors[`${i}.eta`] = "Write when it arrives, e.g. 1–2 working days.";
    else if (eta.length > METHOD_ETA_MAX) errors[`${i}.eta`] = `Keep it to ${METHOD_ETA_MAX} characters or fewer.`;
    return { id: isId(row?.id) ? row.id : null, label, fee, eta, isActive: row?.isActive === true };
  });
  if (!methods.some((method) => method.isActive)) errors.methods = NO_SHIPPING_ON;
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, methods };
}

function checkPayment(raw: unknown): Checked<PaymentMethodInput> {
  if (!Array.isArray(raw) || raw.length === 0 || !raw.every((row) => isId(row?.id))) {
    return { ok: false, errors: { methods: "The payment methods have changed. Reload the page." } };
  }
  const errors: Record<string, string> = {};
  const methods = raw.map((row, i): PaymentMethodInput => {
    const label = str(row.label);
    const description = str(row.description);
    if (!label) errors[`${i}.label`] = "Enter a name.";
    else if (label.length > METHOD_LABEL_MAX) errors[`${i}.label`] = `Keep it to ${METHOD_LABEL_MAX} characters or fewer.`;
    if (!description) errors[`${i}.description`] = "Write a short line for checkout.";
    else if (description.length > METHOD_DESCRIPTION_MAX) errors[`${i}.description`] = `Keep it to ${METHOD_DESCRIPTION_MAX} characters or fewer.`;
    return { id: row.id, label, description, isActive: row.isActive === true };
  });
  if (!methods.some((method) => method.isActive)) errors.methods = NO_PAYMENT_ON;
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, methods };
}

async function save<T>(checked: Checked<T>, send: (token: string, methods: T[]) => Promise<SettingsSaveResult>): Promise<SettingsSaveResult> {
  const { token } = await requireAdmin("/admin/settings");
  if (!checked.ok) return { ok: false, message: FIX_FIELDS, errors: checked.errors };
  try {
    const result = await send(token, checked.methods);
    if (result.ok) updateTag(CHECKOUT_CACHE_TAG); // checkout shows the change at once
    return result;
  } catch (error) {
    console.error(error);
    return { ok: false, message: error instanceof AdminApiError ? error.message : UNAVAILABLE, errors: {} };
  }
}

/** Saves every delivery method at once; the list order is the checkout order. */
export async function saveShippingMethodsAction(raw: unknown): Promise<SettingsSaveResult> {
  return save(checkShipping(raw), saveShippingMethods);
}

export async function savePaymentMethodsAction(raw: unknown): Promise<SettingsSaveResult> {
  return save(checkPayment(raw), savePaymentMethods);
}

/** Seller details printed on invoices; same rules and messages as Laravel (B10.8). */
export async function saveStoreDetailsAction(raw: unknown): Promise<SettingsSaveResult> {
  const { token } = await requireAdmin("/admin/settings");
  const input = (raw ?? {}) as Record<string, unknown>;
  const details: StoreDetails = {
    name: str(input.name),
    address: str(input.address).replace(/\r\n/g, "\n"),
    phone: str(input.phone),
    email: str(input.email),
    tradeLicence: str(input.tradeLicence) || null,
    invoiceNote: str(input.invoiceNote).replace(/\r\n/g, "\n") || null,
  };
  const errors: Record<string, string> = {};
  if (details.name.length < 2) errors.name = "Enter the business name.";
  else if (details.name.length > STORE_NAME_MAX) errors.name = `Keep it to ${STORE_NAME_MAX} characters or fewer.`;
  if (details.address.length < 5) errors.address = "Enter the store address.";
  else if (details.address.length > STORE_ADDRESS_MAX) errors.address = `Keep it to ${STORE_ADDRESS_MAX} characters or fewer.`;
  if (!STORE_PHONE_PATTERN.test(details.phone)) errors.phone = "Enter a phone number.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email) || details.email.length > 120) errors.email = "Enter a valid email address.";
  if ((details.tradeLicence?.length ?? 0) > STORE_TRADE_LICENCE_MAX) errors.trade_licence = `Keep it to ${STORE_TRADE_LICENCE_MAX} characters or fewer.`;
  if ((details.invoiceNote?.length ?? 0) > INVOICE_NOTE_MAX) errors.invoice_note = `Keep it to ${INVOICE_NOTE_MAX} characters or fewer.`;
  if (Object.keys(errors).length) return { ok: false, message: FIX_FIELDS, errors };
  try {
    const result = await saveStoreDetails(token, details);
    if (result.ok) updateTag(STORE_DETAILS_CACHE_TAG); // customer invoices print the new details at once
    return result;
  } catch (error) {
    console.error(error);
    return { ok: false, message: error instanceof AdminApiError ? error.message : UNAVAILABLE, errors: {} };
  }
}

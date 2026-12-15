import { AdminApiError, adminBaseUrl, adminFetch, devOnly, jsonBody, readJson, slugifyName } from "@/lib/api/admin-client";
import {
  devPaymentMethods,
  devShippingMethods,
  devStoreDetails,
  setDevPaymentMethods,
  setDevShippingMethods,
  setDevStoreDetails,
} from "@/lib/api/dev-checkout";
import type { StoreDetails } from "@/types/invoice";
import type {
  AdminStoreSettings,
  PaymentMethodInput,
  SettingsSaveResult,
  ShippingMethodInput,
} from "@/types/admin-settings";

/*
 * Admin store settings against Laravel (feature "admin", src/lib/api/config.ts). docs/backend-prompts.md B10.5.
 * Every request: Accept: application/json, Authorization: Bearer <admin token>.
 *
 *   GET /api/admin/settings → { data: AdminStoreSettings }
 *   PUT /api/admin/settings/shipping-methods { methods: [{ id | null, label, fee, eta, is_active }] }
 *       → { data: AdminStoreSettings } | 422 (errors keyed "methods" or "methods.{i}.{field}")
 *   PUT /api/admin/settings/payment-methods  { methods: [{ id, label, description, is_active }] }
 *       → { data: AdminStoreSettings } | 422
 *   PUT /api/admin/settings/store-details { name, address, phone, email, trade_licence, invoice_note }
 *       → { data: AdminStoreSettings } | 422 (B10.8: the seller block on invoices)
 * The array order is the checkout order.
 */

export { AdminApiError };

export async function getAdminSettings(token: string): Promise<AdminStoreSettings> {
  if (adminBaseUrl()) {
    return (await readJson<{ data: AdminStoreSettings }>(await adminFetch(token, "/api/admin/settings"), "Loading settings")).data;
  }
  devOnly();
  return devSettings();
}

/** Laravel 422 → row errors keyed "{index}.{field}" plus "methods". */
async function readRowErrors(response: Response): Promise<SettingsSaveResult> {
  const data = (await response.json().catch(() => ({}))) as { message?: string; errors?: Record<string, string[]> };
  const errors: Record<string, string> = {};
  for (const [key, messages] of Object.entries(data.errors ?? {})) {
    const field = key === "methods" ? "methods" : key.replace(/^methods\./, "");
    if (!errors[field] && messages[0]) errors[field] = messages[0];
  }
  return { ok: false, message: data.message ?? "Please fix the highlighted fields.", errors };
}

async function put(token: string, path: string, methods: unknown[]): Promise<SettingsSaveResult> {
  const response = await adminFetch(token, path, jsonBody("PUT", { methods }));
  if (response.status === 422) return readRowErrors(response);
  return { ok: true, settings: (await readJson<{ data: AdminStoreSettings }>(response, "Saving settings")).data };
}

export async function saveShippingMethods(token: string, methods: ShippingMethodInput[]): Promise<SettingsSaveResult> {
  if (adminBaseUrl()) {
    return put(
      token,
      "/api/admin/settings/shipping-methods",
      methods.map((method) => ({ id: method.id, label: method.label, fee: method.fee, eta: method.eta, is_active: method.isActive })),
    );
  }
  devOnly();
  const current = devShippingMethods();
  const taken = new Set(methods.flatMap((method) => (method.id ? [method.id] : [])));
  const errors: Record<string, string> = {};
  methods.forEach((method, i) => {
    if (method.id && !current.some((item) => item.id === method.id)) errors[`${i}.label`] = "This delivery method no longer exists. Reload the page.";
  });
  if (Object.keys(errors).length) return { ok: false, message: "Please fix the highlighted fields.", errors };
  setDevShippingMethods(
    methods.map((method) => {
      let id = method.id;
      if (!id) {
        // Laravel's rule: a slug of the label, at most 40 characters, "-2", "-3"… when taken, "delivery" without letters.
        const base = slugifyName(method.label) || "delivery";
        const make = (n: number) => {
          const suffix = n === 1 ? "" : `-${n}`;
          return base.slice(0, 40 - suffix.length).replace(/-+$/, "") + suffix;
        };
        let n = 1;
        id = make(n);
        while (taken.has(id)) id = make(++n);
        taken.add(id);
      }
      return { id, label: method.label, fee: method.fee, eta: method.eta, isActive: method.isActive };
    }),
  );
  return { ok: true, settings: devSettings() };
}

export async function savePaymentMethods(token: string, methods: PaymentMethodInput[]): Promise<SettingsSaveResult> {
  if (adminBaseUrl()) {
    return put(
      token,
      "/api/admin/settings/payment-methods",
      methods.map((method) => ({ id: method.id, label: method.label, description: method.description, is_active: method.isActive })),
    );
  }
  devOnly();
  const current = devPaymentMethods();
  const ids = methods.map((method) => method.id).sort().join();
  if (ids !== current.map((method) => method.id).sort().join()) {
    return { ok: false, message: "The payment methods have changed. Reload the page.", errors: {} };
  }
  setDevPaymentMethods(methods.map((method) => ({ ...method })));
  return { ok: true, settings: devSettings() };
}

/** Seller details printed on invoices. */
export async function saveStoreDetails(token: string, details: StoreDetails): Promise<SettingsSaveResult> {
  if (adminBaseUrl()) {
    const response = await adminFetch(
      token,
      "/api/admin/settings/store-details",
      jsonBody("PUT", {
        name: details.name,
        address: details.address,
        phone: details.phone,
        email: details.email,
        trade_licence: details.tradeLicence,
        invoice_note: details.invoiceNote,
      }),
    );
    if (response.status === 422) return readRowErrors(response);
    return { ok: true, settings: (await readJson<{ data: AdminStoreSettings }>(response, "Saving store details")).data };
  }
  devOnly();
  setDevStoreDetails({ ...details });
  return { ok: true, settings: devSettings() };
}

const devSettings = (): AdminStoreSettings => ({
  shippingMethods: devShippingMethods().map((method) => ({ ...method })),
  paymentMethods: devPaymentMethods().map((method) => ({ ...method })),
  storeDetails: { ...devStoreDetails() },
});

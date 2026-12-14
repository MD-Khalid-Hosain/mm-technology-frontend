/*
 * Which parts of the site talk to the Laravel API.
 *
 *   API_BASE_URL   Laravel root URL, e.g. http://mm-technology-backend.test (no trailing /api).
 *   API_FEATURES   Comma-separated features that use Laravel, e.g. "catalog,auth".
 *                  Unset = every feature (production default). Features not listed keep their
 *                  development mock, so the backend can be connected one step at a time
 *                  (docs/backend-prompts.md).
 */

export const API_FEATURES = ["catalog", "auth", "cart", "orders", "pc-builder", "admin"] as const;

/**
 * - catalog:    categories, products, listings, search
 * - auth:       customer login, registration (OTP), session, My Account
 *               (one switch: they share the session token)
 * - cart:       cart quote (prices, promo codes, reward points)
 * - orders:     placing orders and order details
 * - pc-builder: builder slots, the compatible-parts picker, saving builds and Saved PC Builds
 * - admin:      staff login and the admin screens
 *
 * Laravel product ids differ from the mock's ("1" vs "p1"): with "catalog" on, turn "cart" on too
 * (its mock prices only the mock products). The orders and PC Builder mocks read products
 * through the catalogue, so they work either way.
 */
export type ApiFeature = (typeof API_FEATURES)[number];

function enabledFeatures(): Set<string> | "all" {
  const raw = process.env.API_FEATURES?.trim();
  if (!raw || raw.toLowerCase() === "all") {
    return "all";
  }
  return new Set(
    raw
      .split(",")
      .map((feature) => feature.trim().toLowerCase())
      .filter(Boolean),
  );
}

/** Laravel base URL for `feature`, or null while that feature uses the development mock. */
export function apiBase(feature: ApiFeature): string | null {
  const base = process.env.API_BASE_URL?.trim().replace(/\/+$/, "");
  if (!base) {
    return null;
  }
  const enabled = enabledFeatures();
  return enabled === "all" || enabled.has(feature) ? base : null;
}

/** True while `feature` runs on its in-memory development mock (never in production). */
export function usesDevMock(feature: ApiFeature): boolean {
  return !apiBase(feature) && process.env.NODE_ENV !== "production";
}

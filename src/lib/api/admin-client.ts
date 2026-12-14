import { apiBase, usesDevMock } from "@/lib/api/config";

/*
 * Shared plumbing for the admin API modules (admin-products, admin-catalog).
 * Every request: Accept: application/json, Authorization: Bearer <admin token>.
 */

export const adminBaseUrl = () => apiBase("admin");

export class AdminApiError extends Error {}

export const FORBIDDEN_MESSAGE = "Your account doesn't have permission to do this. Ask a super admin for access.";

export async function adminFetch(token: string, path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${adminBaseUrl()}${path}`, {
    ...init,
    headers: { Accept: "application/json", Authorization: `Bearer ${token}`, ...init.headers },
    cache: "no-store",
  });
  if (response.status === 401) {
    throw new AdminApiError("Your admin session has expired. Please sign in again.");
  }
  if (response.status === 403) {
    // Signed in, but the role lacks this permission (e.g. staff can view the catalogue, not change it).
    throw new AdminApiError(FORBIDDEN_MESSAGE);
  }
  return response;
}

/** JSON request body helper. */
export const jsonBody = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export async function readJson<T>(response: Response, what: string): Promise<T> {
  if (!response.ok) {
    throw new AdminApiError(`${what} failed with status ${response.status}`);
  }
  return (await response.json()) as T;
}

/** First message per top-level key from a Laravel 422 body. */
export function firstErrors(errors: Record<string, string[]> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, messages] of Object.entries(errors ?? {})) {
    const field = key.split(".")[0].replace(/\[\]$/, "");
    if (!out[field] && messages[0]) {
      out[field] = messages[0];
    }
  }
  return out;
}

/** Reads a 422 (or other error) body: { message?, errors? }. */
export async function readValidation(response: Response): Promise<{ message?: string; errors: Record<string, string> }> {
  const data = (await response.json().catch(() => ({}))) as { message?: string; errors?: Record<string, string[]> };
  return { message: data.message, errors: firstErrors(data.errors) };
}

/** Throws unless the development mock may answer (feature "admin" off, not production). */
export function devOnly(): void {
  if (!usesDevMock("admin")) {
    throw new AdminApiError("The admin API is not configured (API_BASE_URL).");
  }
}

export const slugifyName = (value: string) =>
  value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Root paths owned by fixed routes; products and top-level categories cannot use them. */
export const RESERVED_SLUGS = new Set([
  "search", "api", "login", "register", "forgot-password", "account", "pc-builder", "user", "cart", "checkout", "admin",
]);

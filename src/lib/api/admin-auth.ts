import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_SESSION_COOKIE, adminLoginHref } from "@/lib/admin-session";
import { apiBase, usesDevMock } from "@/lib/api/config";
import type { AdminUser } from "@/types/admin";

/*
 * Admin (staff) authentication against Laravel.
 *
 * Laravel endpoints (Sanctum personal access tokens, admin guard):
 *   POST {API_BASE_URL}/api/admin/auth/login   { email, password, device_name: "admin-panel" }
 *        200 → { token, admin: { id, name, email, role } }
 *        401 / 422 → { message }      429 (throttled) → { message }
 *   GET  {API_BASE_URL}/api/admin/auth/me      Bearer token → { admin } | 401
 *   POST {API_BASE_URL}/api/admin/auth/logout  Bearer token → 204
 *
 * Laravel must enforce roles/permissions on every admin endpoint; the checks
 * here only decide which pages to show.
 *
 * While feature "admin" is off (development only) a mock account is used:
 *   admin@mmtechnology.test / admin1234
 */

type AdminLoginResult = { ok: true; token: string; admin: AdminUser } | { ok: false; error: string };

const INVALID_CREDENTIALS = "The email or password is incorrect.";

const baseUrl = () => apiBase("admin");

/** True while the development mock answers instead of Laravel. */
export function usesDevAdminMock() {
  return usesDevMock("admin");
}

/* ---------- Development mock ---------- */

export const DEV_ADMIN_EMAIL = "admin@mmtechnology.test";
export const DEV_ADMIN_PASSWORD = "admin1234";
const DEV_ADMIN: AdminUser = { id: "admin-1", name: "Store Admin", email: DEV_ADMIN_EMAIL, role: "super_admin" };
const DEV_TOKEN_PREFIX = "devadmin.";

function issueDevAdminToken(admin: AdminUser) {
  return DEV_TOKEN_PREFIX + Buffer.from(JSON.stringify(admin)).toString("base64url");
}

function readDevAdminToken(token: string): AdminUser | null {
  if (!usesDevAdminMock() || !token.startsWith(DEV_TOKEN_PREFIX)) {
    return null;
  }
  try {
    const admin = JSON.parse(Buffer.from(token.slice(DEV_TOKEN_PREFIX.length), "base64url").toString("utf8")) as Partial<AdminUser>;
    return typeof admin.id === "string" && typeof admin.name === "string" ? (admin as AdminUser) : null;
  } catch {
    return null;
  }
}

/* ---------- API ---------- */

/** Staff login with email and password. */
export async function loginAdmin(credentials: { email: string; password: string }): Promise<AdminLoginResult> {
  const base = baseUrl();

  if (base) {
    const response = await fetch(`${base}/api/admin/auth/login`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ ...credentials, device_name: "admin-panel" }),
      cache: "no-store",
    });
    const data = (await response.json().catch(() => ({}))) as { token?: string; admin?: AdminUser; message?: string };
    if (response.ok && data.token && data.admin) {
      return { ok: true, token: data.token, admin: data.admin };
    }
    if (response.status === 401 || response.status === 422) {
      return { ok: false, error: data.message ?? INVALID_CREDENTIALS };
    }
    if (response.status === 429) {
      return { ok: false, error: data.message ?? "Too many login attempts. Please wait a few minutes and try again." };
    }
    throw new Error(`Admin login request failed with status ${response.status}`);
  }

  if (!usesDevAdminMock()) {
    return { ok: false, error: "Admin login is temporarily unavailable." };
  }
  const matches = credentials.email === DEV_ADMIN_EMAIL && credentials.password === DEV_ADMIN_PASSWORD;
  return matches ? { ok: true, token: issueDevAdminToken(DEV_ADMIN), admin: DEV_ADMIN } : { ok: false, error: INVALID_CREDENTIALS };
}

/** Ends the token on the Laravel side (logout). */
export async function revokeAdminSession(token: string): Promise<void> {
  const base = baseUrl();
  if (!base) {
    return;
  }
  await fetch(`${base}/api/admin/auth/logout`, {
    method: "POST",
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
    cache: "no-store",
  }).catch((error) => console.error(error));
}

export async function getAdminToken(): Promise<string | null> {
  return (await cookies()).get(ADMIN_SESSION_COOKIE)?.value ?? null;
}

/** The signed-in staff member, or null. Checked once per request. */
export const getAdminSession = cache(async (): Promise<AdminUser | null> => {
  const token = await getAdminToken();
  if (!token) {
    return null;
  }

  const base = baseUrl();
  if (base) {
    const response = await fetch(`${base}/api/admin/auth/me`, {
      headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (response.status === 401 || response.status === 403) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`Admin session request failed with status ${response.status}`);
    }
    const data = (await response.json()) as { admin?: AdminUser };
    return data.admin ?? null;
  }

  return readDevAdminToken(token);
});

/** For admin pages: the signed-in staff member, or a redirect to the admin login. */
export async function requireAdmin(path: string): Promise<{ token: string; admin: AdminUser }> {
  const [token, admin] = await Promise.all([getAdminToken(), getAdminSession()]);
  if (!token || !admin) {
    redirect(adminLoginHref(path));
  }
  return { token, admin };
}

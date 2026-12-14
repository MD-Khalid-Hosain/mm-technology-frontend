import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { demoPassword, readDevToken, SESSION_COOKIE, setDemoPassword } from "@/lib/api/auth";
import { apiBase, type ApiFeature } from "@/lib/api/config";
import type { Customer } from "@/types/auth";
import type {
  AccountOverview,
  AccountSession,
  AddressField,
  DeliveryAddress,
  OrderDetail,
  OrderSummary,
  PasswordField,
  ProfileField,
  RewardPointHistory,
  SavedBuild,
} from "@/types/account";

/*
 * Customer account data (Laravel Sanctum, Bearer token from the httpOnly
 * session cookie). Laravel equivalents:
 *   GET  /api/auth/me                → { customer, reward_points, unread_notifications }
 *   GET  /api/account/overview       → { …me, address, recent_orders }
 *   GET  /api/account/orders         → { data: OrderSummary[] }
 *   GET  /api/account/reward-points  → { balance, data: RewardPointEntry[] }   (newest first)
 *   GET  /api/pc-builds              → { data: SavedBuild[] }
 *   PUT  /api/account/profile        { name, email }            → { customer } | 422
 *   PUT  /api/account/address        { name, phone, district, area, address } → { address } | 422
 *   PUT  /api/account/password       { current_password, password, password_confirmation } → 204 | 422
 *                                    | 429 { message } (5 tries per minute per customer)
 *   POST /api/auth/logout            → 204
 * Feature "auth" (saved builds: "pc-builder"); while it is off (development only) a mock keeps data in memory.
 */

type FieldErrors<Field extends string> = Partial<Record<Field, string>>;
export type SaveResult<Field extends string> =
  | { ok: true }
  | { ok: false; error?: string; fieldErrors?: FieldErrors<Field>; unauthenticated?: boolean };

const baseUrl = () => apiBase("auth");

async function apiFetch(token: string, path: string, init: RequestInit = {}, feature: ApiFeature = "auth") {
  return fetch(`${apiBase(feature)}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });
}

/** Laravel 422 `errors` → form field errors via `keys` (api key → field). */
function mapErrors<Field extends string>(errors: Record<string, string[]> | undefined, keys: Record<string, Field>) {
  const fieldErrors: FieldErrors<Field> = {};
  for (const [key, messages] of Object.entries(errors ?? {})) {
    const field = keys[key];
    if (field && messages[0]) {
      fieldErrors[field] = messages[0];
    }
  }
  return fieldErrors;
}

async function saveRequest<Field extends string>(
  token: string,
  path: string,
  body: unknown,
  keys: Record<string, Field>,
): Promise<SaveResult<Field>> {
  const response = await apiFetch(token, path, { method: "PUT", body: JSON.stringify(body) });
  if (response.ok) {
    return { ok: true };
  }
  if (response.status === 401) {
    return { ok: false, unauthenticated: true };
  }
  if (response.status === 422) {
    const data = (await response.json().catch(() => ({}))) as { message?: string; errors?: Record<string, string[]> };
    const fieldErrors = mapErrors(data.errors, keys);
    return Object.keys(fieldErrors).length ? { ok: false, fieldErrors } : { ok: false, error: data.message };
  }
  if (response.status === 429) {
    const data = (await response.json().catch(() => ({}))) as { message?: string };
    return { ok: false, error: data.message ?? "Too many attempts. Please wait a minute and try again." };
  }
  throw new Error(`PUT ${path} failed with status ${response.status}`);
}

/* ---------- Session ---------- */

export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

/**
 * The signed-in customer, or null for guests and expired sessions. Cached per
 * request, so the header menu and the page share one lookup.
 */
export const getCurrentSession = cache(async (): Promise<AccountSession | null> => {
  const token = await getSessionToken();
  if (!token) {
    return null;
  }

  if (baseUrl()) {
    const response = await apiFetch(token, "/api/auth/me");
    // 401: expired or revoked; 403: the account was blocked (B10.4). Both are signed out.
    if (response.status === 401 || response.status === 403) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`GET /api/auth/me failed with status ${response.status}`);
    }
    const data = (await response.json()) as {
      customer: Customer;
      reward_points?: number;
      unread_notifications?: number;
    };
    return {
      customer: data.customer,
      rewardPoints: data.reward_points ?? 0,
      unreadNotifications: data.unread_notifications ?? 0,
    };
  }

  const customer = readDevToken(token);
  return customer ? { customer, rewardPoints: devStore(customer.id).rewardPoints, unreadNotifications: 0 } : null;
});

/** Session for an account page; guests are sent to login and brought back to `path`. */
export async function requireSession(path: string): Promise<{ token: string; session: AccountSession }> {
  const [token, session] = await Promise.all([getSessionToken(), getCurrentSession()]);
  if (!token || !session) {
    redirect(`/login?next=${encodeURIComponent(path)}`);
  }
  return { token, session };
}

/* ---------- Reads ---------- */

export async function getAccountOverview(token: string, session: AccountSession): Promise<AccountOverview> {
  if (baseUrl()) {
    const response = await apiFetch(token, "/api/account/overview");
    if (!response.ok) {
      throw new Error(`GET /api/account/overview failed with status ${response.status}`);
    }
    const data = (await response.json()) as { address: DeliveryAddress | null; recent_orders: OrderSummary[] };
    return { ...session, address: data.address, recentOrders: data.recent_orders };
  }
  const store = devStore(session.customer.id);
  return { ...session, address: store.address, recentOrders: store.orders.slice(0, 5) };
}

export async function getOrders(token: string, session: AccountSession): Promise<OrderSummary[]> {
  if (baseUrl()) {
    const response = await apiFetch(token, "/api/account/orders");
    if (!response.ok) {
      throw new Error(`GET /api/account/orders failed with status ${response.status}`);
    }
    return ((await response.json()) as { data: OrderSummary[] }).data;
  }
  return devStore(session.customer.id).orders;
}

export async function getRewardPoints(token: string, session: AccountSession): Promise<RewardPointHistory> {
  if (baseUrl()) {
    const response = await apiFetch(token, "/api/account/reward-points");
    if (!response.ok) {
      throw new Error(`GET /api/account/reward-points failed with status ${response.status}`);
    }
    const data = (await response.json()) as { balance: number; data: RewardPointHistory["entries"] };
    return { balance: data.balance, entries: data.data };
  }
  const { rewardPoints } = devStore(session.customer.id);
  // The mock has no ledger: the demo account's starting points are shown as one entry.
  return {
    balance: rewardPoints,
    entries: rewardPoints
      ? [{ id: "dev-start", points: rewardPoints, reason: "Welcome bonus (demo account)", createdAt: "2026-01-01T06:00:00.000Z" }]
      : [],
  };
}

export async function getSavedBuilds(token: string, session: AccountSession): Promise<SavedBuild[]> {
  if (apiBase("pc-builder")) {
    const response = await apiFetch(token, "/api/pc-builds", {}, "pc-builder");
    if (!response.ok) {
      throw new Error(`GET /api/pc-builds failed with status ${response.status}`);
    }
    return ((await response.json()) as { data: SavedBuild[] }).data;
  }
  return devStore(session.customer.id).builds;
}

/* ---------- Writes ---------- */

/** Updates name and email. Returns the updated customer for the dev session token. */
export async function updateProfile(
  token: string,
  customer: Customer,
  input: { name: string; email: string },
): Promise<SaveResult<ProfileField>> {
  if (baseUrl()) {
    return saveRequest(token, "/api/account/profile", input, { name: "name", email: "email" });
  }
  assertDevMock();
  if (input.email === "demo@mmtechnology.test" && customer.id !== "demo") {
    return { ok: false, fieldErrors: { email: "An account with this email address already exists." } };
  }
  return { ok: true };
}

export async function saveAddress(
  token: string,
  customer: Customer,
  address: DeliveryAddress,
): Promise<SaveResult<AddressField>> {
  if (baseUrl()) {
    return saveRequest(token, "/api/account/address", address, {
      name: "name",
      phone: "phone",
      district: "district",
      area: "area",
      address: "address",
    });
  }
  assertDevMock();
  devStore(customer.id).address = address;
  return { ok: true };
}

export async function changePassword(
  token: string,
  customer: Customer,
  input: { currentPassword: string; password: string },
): Promise<SaveResult<PasswordField>> {
  if (baseUrl()) {
    return saveRequest(
      token,
      "/api/account/password",
      { current_password: input.currentPassword, password: input.password, password_confirmation: input.password },
      { current_password: "currentPassword", password: "password", password_confirmation: "passwordConfirmation" },
    );
  }
  assertDevMock();
  // The mock knows only the demo account's password; other mock accounts accept any.
  if (customer.id === "demo") {
    if (input.currentPassword !== demoPassword()) {
      return { ok: false, fieldErrors: { currentPassword: "Your current password is incorrect." } };
    }
    setDemoPassword(input.password);
  }
  return { ok: true };
}

/** Revokes the token on the API (best effort: the cookie is removed regardless). */
export async function revokeSession(token: string) {
  if (!baseUrl()) {
    return;
  }
  try {
    await apiFetch(token, "/api/auth/logout", { method: "POST" });
  } catch (error) {
    console.error(error);
  }
}

/* ---------- Development mock ---------- */

type DevAccount = {
  address: DeliveryAddress | null;
  orders: OrderSummary[];
  orderDetails: Map<string, OrderDetail>;
  builds: SavedBuild[];
  rewardPoints: number;
};

/** The demo account starts with some points so reward redemption can be tried. */
const DEV_DEMO_POINTS = 500;

const devGlobal = globalThis as typeof globalThis & { __mmDevAccounts?: Map<string, DevAccount> };
const devAccounts = (devGlobal.__mmDevAccounts ??= new Map<string, DevAccount>());

function assertDevMock() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("The Laravel API is not configured for this feature (API_BASE_URL / API_FEATURES)");
  }
}

/** In-memory account data per mock customer (cleared when the dev server restarts). */
export function devStore(customerId: string): DevAccount {
  let account = devAccounts.get(customerId);
  if (!account) {
    account = {
      address: null,
      orders: [],
      orderDetails: new Map(),
      builds: [],
      rewardPoints: customerId === "demo" ? DEV_DEMO_POINTS : 0,
    };
    devAccounts.set(customerId, account);
  }
  // Entries made by an older version of this mock survive hot reloads: fill in fields added since.
  account.orderDetails ??= new Map();
  account.builds ??= [];
  account.rewardPoints ??= customerId === "demo" ? DEV_DEMO_POINTS : 0;
  return account;
}

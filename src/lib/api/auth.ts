import { connection } from "next/server";
import { isDevCustomerBlocked } from "@/lib/api/admin-dev-customers";
import { apiBase } from "@/lib/api/config";
import type { Customer, NewPasswordField, PasswordReset, PendingRegistration, RegisterField } from "@/types/auth";

/** httpOnly cookie holding the Laravel (Sanctum) access token. */
export const SESSION_COOKIE = "mm_session";
/** "Remember me" keeps the session for 30 days; otherwise it ends with the browser session. */
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

type AuthSuccess = { ok: true; token: string; customer: Customer };
type LoginResult = AuthSuccess | { ok: false; error: string };
type RegisterResult =
  | { ok: true; verification: PendingRegistration }
  | { ok: false; error?: string; fieldErrors?: Partial<Record<RegisterField, string>> };
/** `closed`: the registration can no longer be completed; the customer must start over. */
type VerifyResult = AuthSuccess | { ok: false; error: string; closed?: boolean };
type ResendResult = { ok: true; verification: PendingRegistration } | { ok: false; error: string; closed?: boolean };

const INVALID_CREDENTIALS = "The phone number / email or password is incorrect.";
/** Laravel answers 403 with its own message for a blocked account; this is the fallback. */
const ACCOUNT_BLOCKED = "This account has been blocked. Please call us on 09609663284.";
const INVALID_CODE = "The code is incorrect. Please check it and try again.";
const REGISTRATION_CLOSED = "This verification has expired. Please start your registration again.";

/**
 * Development-only session token (feature "auth" off): carries the customer so
 * the mock account pages survive dev-server restarts. Never issued in production.
 */
export function issueDevToken(customer: Customer): string {
  return `demo.${Buffer.from(JSON.stringify(customer)).toString("base64url")}`;
}

export function readDevToken(token: string): Customer | null {
  if (process.env.NODE_ENV === "production" || !token.startsWith("demo.")) {
    return null;
  }
  try {
    const customer = JSON.parse(Buffer.from(token.slice(5), "base64url").toString("utf8")) as Partial<Customer>;
    if (typeof customer.id !== "string" || typeof customer.name !== "string") {
      return null;
    }
    // Blocking in the admin mock signs the account out, as Laravel revokes its tokens.
    return isDevCustomerBlocked(customer.id) ? null : (customer as Customer);
  } catch {
    return null;
  }
}

/** The demo account's starting password (dev mock only). */
export const DEMO_PASSWORD = "demo1234";

/**
 * Development-only demo account, used while feature "auth" is off so the
 * login flow can be tried end to end. Never used in production builds.
 */
const DEMO_CUSTOMER = {
  customer: { id: "demo", name: "Demo Customer", email: "demo@mmtechnology.test", phone: "01700000000" },
};

/** Kept on globalThis so a mock password change or reset survives dev hot reloads (not restarts). */
const demoStore = globalThis as typeof globalThis & { __mmDemoPassword?: string };

/** The demo account's current password (dev mock only). */
export function demoPassword(): string {
  return demoStore.__mmDemoPassword ?? DEMO_PASSWORD;
}

/** Changes the demo account's password (dev mock only). */
export function setDemoPassword(password: string) {
  demoStore.__mmDemoPassword = password;
}

/**
 * Customer login. `login` is an email or a normalised mobile number (01XXXXXXXXX).
 *
 * Laravel equivalent (Sanctum personal access token):
 *   POST {API_BASE_URL}/api/auth/login
 *   body   { login, password, device_name: "storefront" }
 *   200 →  { token, customer: { id, name, email, phone } }
 *   401 / 422 → { message }
 *   403 → { message }   (blocked account, B10.4)
 *   429 → { message }   (5 attempts per minute per login)
 */
export async function loginCustomer(credentials: { login: string; password: string }): Promise<LoginResult> {
  const baseUrl = apiBase("auth");

  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ ...credentials, device_name: "storefront" }),
      cache: "no-store",
    });
    const data = (await response.json().catch(() => ({}))) as {
      token?: string;
      customer?: Customer;
      message?: string;
    };
    if (response.ok && data.token && data.customer) {
      return { ok: true, token: data.token, customer: data.customer };
    }
    if (response.status === 401 || response.status === 422) {
      return { ok: false, error: data.message ?? INVALID_CREDENTIALS };
    }
    if (response.status === 403) {
      return { ok: false, error: data.message ?? ACCOUNT_BLOCKED };
    }
    if (response.status === 429) {
      return { ok: false, error: data.message ?? "Too many login attempts. Please wait a minute and try again." };
    }
    throw new Error(`Login request failed with status ${response.status}`);
  }

  if (process.env.NODE_ENV === "production") {
    return { ok: false, error: "Login is temporarily unavailable. Please try again later." };
  }

  const { customer } = DEMO_CUSTOMER;
  const matches =
    (credentials.login === customer.email || credentials.login === customer.phone) &&
    credentials.password === demoPassword();
  if (matches && isDevCustomerBlocked(customer.id)) {
    return { ok: false, error: ACCOUNT_BLOCKED };
  }
  return matches
    ? { ok: true, token: issueDevToken(customer), customer }
    : { ok: false, error: INVALID_CREDENTIALS };
}

/** Laravel validation keys → register form fields. */
const REGISTER_FIELD_KEYS: Record<string, RegisterField> = {
  name: "name",
  phone: "phone",
  email: "email",
  password: "password",
  password_confirmation: "passwordConfirmation",
};

/**
 * Step 1 of registration: validates the details and sends a one-time code to
 * the customer's mobile and email. The account is created in step 2
 * ({@link verifyRegistration}).
 *
 * Laravel equivalent:
 *   POST {API_BASE_URL}/api/auth/register
 *   body   { name, phone, email, password, password_confirmation }
 *   202 →  { verification: { id, phone, email, code_length, expires_in, resend_in } }   (phone/email masked)
 *   422 →  { message, errors: { phone: ["The phone has already been taken."], … } }
 *   429 →  { message, retry_after }   (6 codes per mobile number per hour, resends included)
 */
export async function registerCustomer(input: {
  name: string;
  phone: string;
  email: string;
  password: string;
}): Promise<RegisterResult> {
  const baseUrl = apiBase("auth");

  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, password_confirmation: input.password }),
      cache: "no-store",
    });
    const data = (await response.json().catch(() => ({}))) as {
      verification?: ApiVerification;
      message?: string;
      errors?: Record<string, string[]>;
    };
    if (response.ok && data.verification) {
      return { ok: true, verification: fromApiVerification(data.verification) };
    }
    if (response.status === 422) {
      const fieldErrors: Partial<Record<RegisterField, string>> = {};
      for (const [key, messages] of Object.entries(data.errors ?? {})) {
        const field = REGISTER_FIELD_KEYS[key];
        if (field && messages[0]) {
          fieldErrors[field] = messages[0];
        }
      }
      return Object.keys(fieldErrors).length > 0
        ? { ok: false, fieldErrors }
        : { ok: false, error: data.message ?? "Please check your details and try again." };
    }
    if (response.status === 429) {
      return { ok: false, error: data.message ?? "Too many codes were sent to this mobile number. Please try again later." };
    }
    throw new Error(`Register request failed with status ${response.status}`);
  }

  if (process.env.NODE_ENV === "production") {
    return { ok: false, error: "Registration is temporarily unavailable. Please try again later." };
  }

  // Development mock: the demo account's phone and email are already taken.
  const taken = DEMO_CUSTOMER.customer;
  const fieldErrors: Partial<Record<RegisterField, string>> = {};
  if (input.phone === taken.phone) {
    fieldErrors.phone = "An account with this mobile number already exists.";
  }
  if (input.email === taken.email) {
    fieldErrors.email = "An account with this email address already exists.";
  }
  if (fieldErrors.phone || fieldErrors.email) {
    return { ok: false, fieldErrors };
  }
  const now = Date.now();
  const pending: MockPending = {
    id: crypto.randomUUID(),
    customer: { id: crypto.randomUUID(), name: input.name, email: input.email, phone: input.phone },
    expiresAt: now + OTP_TTL_SECONDS * 1000,
    resendAt: now + OTP_RESEND_SECONDS * 1000,
    attemptsLeft: OTP_MAX_ATTEMPTS,
  };
  mockPending.set(pending.id, pending);
  console.info(`[dev] Registration code for ${input.phone}: ${DEV_OTP_CODE}`);
  return { ok: true, verification: mockVerification(pending) };
}

/**
 * The pending registration behind /register/otp/{id}, or null when it does
 * not exist or has been closed.
 *
 * Laravel equivalent:
 *   GET {API_BASE_URL}/api/auth/register/{id}
 *   200 → { verification }   404 / 410 → closed
 */
export async function getPendingRegistration(id: string): Promise<PendingRegistration | null> {
  const baseUrl = apiBase("auth");

  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/auth/register/${encodeURIComponent(id)}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (response.status === 404 || response.status === 410) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`Pending registration request failed with status ${response.status}`);
    }
    const data = (await response.json()) as { verification: ApiVerification };
    return fromApiVerification(data.verification);
  }

  // Request-time data (expiry countdown): never part of a prerender.
  await connection();
  if (process.env.NODE_ENV === "production") {
    return null;
  }
  const pending = mockPending.get(id);
  return pending ? mockVerification(pending) : null;
}

/**
 * Step 2 of registration: checks the code, creates the account and signs the
 * customer in.
 *
 * Laravel equivalent:
 *   POST {API_BASE_URL}/api/auth/register/{id}/verify
 *   body   { code, device_name: "storefront" }
 *   201 →  { token, customer }
 *   422 →  { message: "The code is incorrect. 2 attempts left." }
 *   404 / 410 / 429 → { message }   (expired, unknown, or too many attempts: start over)
 */
export async function verifyRegistration(id: string, code: string): Promise<VerifyResult> {
  const baseUrl = apiBase("auth");

  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/auth/register/${encodeURIComponent(id)}/verify`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ code, device_name: "storefront" }),
      cache: "no-store",
    });
    const data = (await response.json().catch(() => ({}))) as {
      token?: string;
      customer?: Customer;
      message?: string;
    };
    if (response.ok && data.token && data.customer) {
      return { ok: true, token: data.token, customer: data.customer };
    }
    if (response.status === 422) {
      return { ok: false, error: data.message ?? INVALID_CODE };
    }
    if (response.status === 404 || response.status === 410 || response.status === 429) {
      return { ok: false, closed: true, error: data.message ?? REGISTRATION_CLOSED };
    }
    throw new Error(`Verify request failed with status ${response.status}`);
  }

  if (process.env.NODE_ENV === "production") {
    return { ok: false, closed: true, error: REGISTRATION_CLOSED };
  }

  const pending = mockPending.get(id);
  if (!pending) {
    return { ok: false, closed: true, error: REGISTRATION_CLOSED };
  }
  if (Date.now() > pending.expiresAt) {
    return { ok: false, error: "This code has expired. Please request a new code." };
  }
  if (code !== DEV_OTP_CODE) {
    pending.attemptsLeft -= 1;
    if (pending.attemptsLeft <= 0) {
      mockPending.delete(id);
      return { ok: false, closed: true, error: "Too many incorrect attempts. Please start over." };
    }
    return {
      ok: false,
      error: `The code is incorrect. ${pending.attemptsLeft} attempt${pending.attemptsLeft === 1 ? "" : "s"} left.`,
    };
  }
  mockPending.delete(id);
  return { ok: true, token: issueDevToken(pending.customer), customer: pending.customer };
}

/**
 * Sends a new code (the old one stops working).
 *
 * Laravel equivalent:
 *   POST {API_BASE_URL}/api/auth/register/{id}/resend
 *   200 → { verification }
 *   429 → { message, retry_after }   404 / 410 → closed
 */
export async function resendRegistrationCode(id: string): Promise<ResendResult> {
  const baseUrl = apiBase("auth");

  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/auth/register/${encodeURIComponent(id)}/resend`, {
      method: "POST",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    const data = (await response.json().catch(() => ({}))) as {
      verification?: ApiVerification;
      message?: string;
    };
    if (response.ok && data.verification) {
      return { ok: true, verification: fromApiVerification(data.verification) };
    }
    if (response.status === 429) {
      return { ok: false, error: data.message ?? "Please wait a moment before requesting a new code." };
    }
    if (response.status === 404 || response.status === 410) {
      return { ok: false, closed: true, error: data.message ?? REGISTRATION_CLOSED };
    }
    throw new Error(`Resend request failed with status ${response.status}`);
  }

  if (process.env.NODE_ENV === "production") {
    return { ok: false, closed: true, error: REGISTRATION_CLOSED };
  }

  const pending = mockPending.get(id);
  if (!pending) {
    return { ok: false, closed: true, error: REGISTRATION_CLOSED };
  }
  const now = Date.now();
  if (now < pending.resendAt) {
    const wait = Math.ceil((pending.resendAt - now) / 1000);
    return { ok: false, error: `Please wait ${wait}s before requesting a new code.` };
  }
  pending.expiresAt = now + OTP_TTL_SECONDS * 1000;
  pending.resendAt = now + OTP_RESEND_SECONDS * 1000;
  pending.attemptsLeft = OTP_MAX_ATTEMPTS;
  console.info(`[dev] New registration code for ${pending.customer.phone}: ${DEV_OTP_CODE}`);
  return { ok: true, verification: mockVerification(pending) };
}

/* ---------- Password reset (forgot password) ---------- */

type ForgotResult = { ok: true; reset: PasswordReset } | { ok: false; error?: string; fieldError?: string };
type CodeResult = { ok: true; reset: PasswordReset } | { ok: false; error: string; closed?: boolean };
type NewPasswordResult =
  | AuthSuccess
  | { ok: false; error?: string; closed?: boolean; fieldErrors?: Partial<Record<NewPasswordField, string>> };

const RESET_CLOSED = "This reset link has expired. Please request a new code.";
const NO_ACCOUNT = "We couldn't find an account with that mobile number or email address.";

/**
 * Step 1 of a password reset: sends a one-time code to the account's mobile
 * (and email, when it has one). `login` is an email or a normalised mobile number.
 *
 * Laravel equivalent:
 *   POST {API_BASE_URL}/api/auth/password/forgot
 *   body   { login }
 *   202 →  { reset: { id, phone, email, code_length, expires_in, resend_in, verified: false } }   (phone/email masked)
 *   422 →  { message, errors: { login: ["We couldn't find an account with that mobile number or email address."] } }
 *   403 →  { message }   (blocked account, B10.4)
 *   429 →  { message, retry_after }   (codes per account per hour, shared with resends)
 */
export async function startPasswordReset(login: string): Promise<ForgotResult> {
  const baseUrl = apiBase("auth");

  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/auth/password/forgot`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ login }),
      cache: "no-store",
    });
    const data = (await response.json().catch(() => ({}))) as {
      reset?: ApiVerification;
      message?: string;
      errors?: Record<string, string[]>;
    };
    if (response.ok && data.reset) {
      return { ok: true, reset: fromApiReset(data.reset) };
    }
    if (response.status === 422) {
      const fieldError = data.errors?.login?.[0];
      return fieldError ? { ok: false, fieldError } : { ok: false, error: data.message ?? NO_ACCOUNT };
    }
    if (response.status === 403) {
      return { ok: false, error: data.message ?? ACCOUNT_BLOCKED };
    }
    if (response.status === 429) {
      return { ok: false, error: data.message ?? "Too many codes were sent to this account. Please try again later." };
    }
    throw new Error(`Forgot password request failed with status ${response.status}`);
  }

  if (process.env.NODE_ENV === "production") {
    return { ok: false, error: "Password reset is temporarily unavailable. Please try again later." };
  }

  // Development mock: only the demo account exists.
  const { customer } = DEMO_CUSTOMER;
  if (login !== customer.phone && login !== customer.email) {
    return { ok: false, fieldError: NO_ACCOUNT };
  }
  if (isDevCustomerBlocked(customer.id)) {
    return { ok: false, error: ACCOUNT_BLOCKED };
  }
  const now = Date.now();
  const reset: MockReset = {
    id: crypto.randomUUID(),
    customer,
    expiresAt: now + OTP_TTL_SECONDS * 1000,
    resendAt: now + OTP_RESEND_SECONDS * 1000,
    attemptsLeft: OTP_MAX_ATTEMPTS,
    verified: false,
  };
  mockResets.set(reset.id, reset);
  console.info(`[dev] Password reset code for ${customer.phone}: ${DEV_OTP_CODE}`);
  return { ok: true, reset: mockReset(reset) };
}

/**
 * The password reset behind /forgot-password/{id}, or null when it does not
 * exist, has expired or has been used.
 *
 * Laravel equivalent:
 *   GET {API_BASE_URL}/api/auth/password/reset/{id}
 *   200 → { reset }   404 / 410 → closed
 */
export async function getPasswordReset(id: string): Promise<PasswordReset | null> {
  const baseUrl = apiBase("auth");

  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/auth/password/reset/${encodeURIComponent(id)}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    // 403: the account was blocked after the reset started (B10.4): treat it as closed.
    if (response.status === 403 || response.status === 404 || response.status === 410) {
      return null;
    }
    if (!response.ok) {
      throw new Error(`Password reset request failed with status ${response.status}`);
    }
    const data = (await response.json()) as { reset: ApiVerification };
    return fromApiReset(data.reset);
  }

  // Request-time data (expiry countdown): never part of a prerender.
  await connection();
  if (process.env.NODE_ENV === "production") {
    return null;
  }
  const reset = mockResets.get(id);
  if (reset && Date.now() > reset.expiresAt && reset.verified) {
    mockResets.delete(id);
    return null;
  }
  return reset ? mockReset(reset) : null;
}

/**
 * Step 2: checks the code. The reset is then verified and the customer has
 * 10 minutes to choose a new password.
 *
 * Laravel equivalent:
 *   POST {API_BASE_URL}/api/auth/password/reset/{id}/verify
 *   body   { code }
 *   200 →  { reset }   (verified: true, expires_in: seconds left to set the password)
 *   422 →  { message: "The code is incorrect. 2 attempts left." }
 *   404 / 410 / 429 → { message }   (expired, unknown, or too many attempts: start over)
 *   403 →  { message }   (the account was blocked after the reset started, B10.4)
 */
export async function verifyPasswordResetCode(id: string, code: string): Promise<CodeResult> {
  const baseUrl = apiBase("auth");

  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/auth/password/reset/${encodeURIComponent(id)}/verify`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
      cache: "no-store",
    });
    const data = (await response.json().catch(() => ({}))) as { reset?: ApiVerification; message?: string };
    if (response.ok && data.reset) {
      return { ok: true, reset: fromApiReset(data.reset) };
    }
    if (response.status === 422) {
      return { ok: false, error: data.message ?? INVALID_CODE };
    }
    if (response.status === 403) {
      return { ok: false, closed: true, error: data.message ?? ACCOUNT_BLOCKED };
    }
    if (response.status === 404 || response.status === 410 || response.status === 429) {
      return { ok: false, closed: true, error: data.message ?? RESET_CLOSED };
    }
    throw new Error(`Password reset verify request failed with status ${response.status}`);
  }

  if (process.env.NODE_ENV === "production") {
    return { ok: false, closed: true, error: RESET_CLOSED };
  }

  const reset = mockResets.get(id);
  if (!reset) {
    return { ok: false, closed: true, error: RESET_CLOSED };
  }
  if (Date.now() > reset.expiresAt) {
    return { ok: false, error: "This code has expired. Please request a new code." };
  }
  if (code !== DEV_OTP_CODE) {
    reset.attemptsLeft -= 1;
    if (reset.attemptsLeft <= 0) {
      mockResets.delete(id);
      return { ok: false, closed: true, error: "Too many incorrect attempts. Please request a new code." };
    }
    return {
      ok: false,
      error: `The code is incorrect. ${reset.attemptsLeft} attempt${reset.attemptsLeft === 1 ? "" : "s"} left.`,
    };
  }
  reset.verified = true;
  reset.expiresAt = Date.now() + OTP_TTL_SECONDS * 1000;
  return { ok: true, reset: mockReset(reset) };
}

/**
 * Sends a new code (the old one stops working). Not available once verified.
 *
 * Laravel equivalent:
 *   POST {API_BASE_URL}/api/auth/password/reset/{id}/resend
 *   200 → { reset }
 *   429 → { message, retry_after }   404 / 410 → closed   409 → { message } (already verified)
 */
export async function resendPasswordResetCode(id: string): Promise<CodeResult> {
  const baseUrl = apiBase("auth");

  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/auth/password/reset/${encodeURIComponent(id)}/resend`, {
      method: "POST",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    const data = (await response.json().catch(() => ({}))) as { reset?: ApiVerification; message?: string };
    if (response.ok && data.reset) {
      return { ok: true, reset: fromApiReset(data.reset) };
    }
    if (response.status === 429 || response.status === 409) {
      return { ok: false, error: data.message ?? "Please wait a moment before requesting a new code." };
    }
    if (response.status === 403) {
      return { ok: false, closed: true, error: data.message ?? ACCOUNT_BLOCKED };
    }
    if (response.status === 404 || response.status === 410) {
      return { ok: false, closed: true, error: data.message ?? RESET_CLOSED };
    }
    throw new Error(`Password reset resend request failed with status ${response.status}`);
  }

  if (process.env.NODE_ENV === "production") {
    return { ok: false, closed: true, error: RESET_CLOSED };
  }

  const reset = mockResets.get(id);
  if (!reset) {
    return { ok: false, closed: true, error: RESET_CLOSED };
  }
  if (reset.verified) {
    return { ok: false, error: "This code has already been confirmed. Choose your new password." };
  }
  const now = Date.now();
  if (now < reset.resendAt) {
    const wait = Math.ceil((reset.resendAt - now) / 1000);
    return { ok: false, error: `Please wait ${wait}s before requesting a new code.` };
  }
  reset.expiresAt = now + OTP_TTL_SECONDS * 1000;
  reset.resendAt = now + OTP_RESEND_SECONDS * 1000;
  reset.attemptsLeft = OTP_MAX_ATTEMPTS;
  console.info(`[dev] New password reset code for ${reset.customer.phone}: ${DEV_OTP_CODE}`);
  return { ok: true, reset: mockReset(reset) };
}

/** Laravel validation keys → new password form fields. */
const NEW_PASSWORD_FIELD_KEYS: Record<string, NewPasswordField> = {
  password: "password",
  password_confirmation: "passwordConfirmation",
};

/**
 * Step 3: sets the new password on a verified reset and signs the customer
 * in. The API signs the account out everywhere else.
 *
 * Laravel equivalent:
 *   POST {API_BASE_URL}/api/auth/password/reset/{id}
 *   body   { password, password_confirmation, device_name: "storefront" }
 *   200 →  { token, customer }
 *   422 →  { message, errors: { password: ["…"] } }
 *   403 →  { message }   (code not verified yet)
 *   404 / 410 → { message }   (expired, unknown or already used: start over)
 */
export async function resetPassword(id: string, password: string): Promise<NewPasswordResult> {
  const baseUrl = apiBase("auth");

  if (baseUrl) {
    const response = await fetch(`${baseUrl}/api/auth/password/reset/${encodeURIComponent(id)}`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ password, password_confirmation: password, device_name: "storefront" }),
      cache: "no-store",
    });
    const data = (await response.json().catch(() => ({}))) as {
      token?: string;
      customer?: Customer;
      message?: string;
      errors?: Record<string, string[]>;
    };
    if (response.ok && data.token && data.customer) {
      return { ok: true, token: data.token, customer: data.customer };
    }
    if (response.status === 422) {
      const fieldErrors: Partial<Record<NewPasswordField, string>> = {};
      for (const [key, messages] of Object.entries(data.errors ?? {})) {
        const field = NEW_PASSWORD_FIELD_KEYS[key];
        if (field && messages[0]) {
          fieldErrors[field] = messages[0];
        }
      }
      return Object.keys(fieldErrors).length > 0
        ? { ok: false, fieldErrors }
        : { ok: false, error: data.message ?? "Please choose a different password." };
    }
    // 403: code not verified yet, or the account was blocked meanwhile (B10.4): Laravel's message says which.
    if (response.status === 403 || response.status === 404 || response.status === 410) {
      return { ok: false, closed: true, error: data.message ?? RESET_CLOSED };
    }
    throw new Error(`Reset password request failed with status ${response.status}`);
  }

  if (process.env.NODE_ENV === "production") {
    return { ok: false, closed: true, error: RESET_CLOSED };
  }

  const reset = mockResets.get(id);
  if (!reset || !reset.verified || Date.now() > reset.expiresAt) {
    mockResets.delete(id);
    return { ok: false, closed: true, error: RESET_CLOSED };
  }
  mockResets.delete(id);
  setDemoPassword(password);
  return { ok: true, token: issueDevToken(reset.customer), customer: reset.customer };
}

/* ---------- API shape ---------- */

type ApiVerification = {
  id: string;
  phone: string;
  email: string;
  code_length?: number;
  expires_in: number;
  resend_in: number;
  /** Password resets only. */
  verified?: boolean;
};

function fromApiVerification(data: ApiVerification): PendingRegistration {
  return {
    id: data.id,
    phone: data.phone,
    email: data.email,
    codeLength: data.code_length ?? OTP_LENGTH,
    expiresIn: Math.max(0, Math.round(data.expires_in)),
    resendIn: Math.max(0, Math.round(data.resend_in)),
  };
}

function fromApiReset(data: ApiVerification): PasswordReset {
  return { ...fromApiVerification({ ...data, email: data.email ?? "" }), verified: Boolean(data.verified) };
}

/* ---------- Development mock (feature "auth" off) ---------- */

/** Every mock registration accepts this code; it is also logged to the dev server console. */
export const DEV_OTP_CODE = "1234";
const OTP_LENGTH = 4;
const OTP_TTL_SECONDS = 10 * 60;
const OTP_RESEND_SECONDS = 30;
const OTP_MAX_ATTEMPTS = 5;

type MockPending = {
  id: string;
  customer: Customer & { email: string; phone: string };
  expiresAt: number;
  resendAt: number;
  attemptsLeft: number;
};

/** Kept on globalThis so pending registrations survive dev hot reloads. */
const mockStore = globalThis as typeof globalThis & { __mmPendingRegistrations?: Map<string, MockPending> };
const mockPending = (mockStore.__mmPendingRegistrations ??= new Map<string, MockPending>());

type MockReset = MockPending & { verified: boolean };

/** Kept on globalThis so password resets survive dev hot reloads. */
const resetStore = globalThis as typeof globalThis & { __mmPasswordResets?: Map<string, MockReset> };
const mockResets = (resetStore.__mmPasswordResets ??= new Map<string, MockReset>());

function mockReset(reset: MockReset): PasswordReset {
  return { ...mockVerification(reset), verified: reset.verified };
}

function mockVerification(pending: MockPending): PendingRegistration {
  const now = Date.now();
  return {
    id: pending.id,
    phone: maskPhone(pending.customer.phone),
    email: maskEmail(pending.customer.email),
    codeLength: OTP_LENGTH,
    expiresIn: Math.max(0, Math.round((pending.expiresAt - now) / 1000)),
    resendIn: Math.max(0, Math.round((pending.resendAt - now) / 1000)),
  };
}

/** "01912345627" → "019******27" */
function maskPhone(phone: string) {
  return phone.length > 5 ? `${phone.slice(0, 3)}${"*".repeat(phone.length - 5)}${phone.slice(-2)}` : phone;
}

/** "khalid@gmail.com" → "kh***@gmail.com" */
function maskEmail(email: string) {
  const [user, domain] = email.split("@");
  return domain ? `${user.slice(0, 2)}***@${domain}` : email;
}

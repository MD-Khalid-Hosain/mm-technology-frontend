"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  loginCustomer,
  registerCustomer,
  resendRegistrationCode,
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  verifyRegistration,
} from "@/lib/api/auth";
import { isEmail, normalizeBdPhone, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, safeRedirectPath } from "@/lib/validation";
import type { LoginState, OtpResendState, OtpState, RegisterState } from "@/types/auth";

const SERVER_UNREACHABLE = "We couldn't reach the server. Please try again in a moment.";

/** Stores the Laravel token in an httpOnly cookie; `remember` keeps it for 30 days. */
async function startSession(token: string, remember: boolean) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    ...(remember ? { maxAge: SESSION_MAX_AGE } : {}),
  });
}

/** Validates the login form and signs the customer in; the form then loads `next`. */
export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const loginValue = String(formData.get("login") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const remember = formData.get("remember") === "on";
  const values = { login: loginValue, remember };

  const email = isEmail(loginValue) ? loginValue.toLowerCase() : null;
  const phone = email ? null : normalizeBdPhone(loginValue);

  const fieldErrors: LoginState["fieldErrors"] = {};
  if (!loginValue) {
    fieldErrors.login = "Enter your mobile number or email address.";
  } else if (!email && !phone) {
    fieldErrors.login = "Enter a valid email or an 11-digit mobile number (01XXXXXXXXX).";
  }
  if (!password) {
    fieldErrors.password = "Enter your password.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  let token: string;
  try {
    const result = await loginCustomer({ login: (email ?? phone)!, password });
    if (!result.ok) {
      return { error: result.error, values };
    }
    token = result.token;
  } catch (error) {
    console.error(error);
    return { error: SERVER_UNREACHABLE, values };
  }

  await startSession(token, remember);
  return { redirectTo: safeRedirectPath(formData.get("next")) };
}

/** Validates the registration form and starts phone/email verification (/register/otp/{id}). */
export async function register(_previous: RegisterState, formData: FormData): Promise<RegisterState> {
  const name = String(formData.get("name") ?? "").trim().replace(/\s+/g, " ");
  const phoneInput = String(formData.get("phone") ?? "").trim();
  const emailInput = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const passwordConfirmation = String(formData.get("passwordConfirmation") ?? "");
  const values = { name, phone: phoneInput, email: emailInput };

  const phone = normalizeBdPhone(phoneInput);
  const email = emailInput.toLowerCase();

  const fieldErrors: RegisterState["fieldErrors"] = {};
  if (name.length < 2) {
    fieldErrors.name = name ? "Name must be at least 2 characters." : "Enter your full name.";
  } else if (name.length > 60) {
    fieldErrors.name = "Name must be 60 characters or fewer.";
  }
  if (!phoneInput) {
    fieldErrors.phone = "Enter your mobile number.";
  } else if (!phone) {
    fieldErrors.phone = "Enter a valid 11-digit mobile number (01XXXXXXXXX).";
  }
  if (!emailInput) {
    fieldErrors.email = "Enter your email address.";
  } else if (!isEmail(email)) {
    fieldErrors.email = "Enter a valid email address, e.g. you@example.com.";
  }
  if (!password) {
    fieldErrors.password = "Enter a password.";
  } else if (password.length < PASSWORD_MIN_LENGTH) {
    fieldErrors.password = `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  } else if (password.length > PASSWORD_MAX_LENGTH) {
    fieldErrors.password = `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`;
  }
  if (!passwordConfirmation) {
    fieldErrors.passwordConfirmation = "Repeat your password.";
  } else if (password && passwordConfirmation !== password) {
    fieldErrors.passwordConfirmation = "Passwords do not match.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  let verificationId: string;
  try {
    const result = await registerCustomer({ name, phone: phone!, email, password });
    if (!result.ok) {
      return { error: result.error, fieldErrors: result.fieldErrors, values };
    }
    verificationId = result.verification.id;
  } catch (error) {
    console.error(error);
    return { error: SERVER_UNREACHABLE, values };
  }

  // Step 2: the customer confirms the code sent to their mobile and email.
  const next = safeRedirectPath(formData.get("next"));
  redirect(`/register/otp/${encodeURIComponent(verificationId)}${next === "/" ? "" : `?next=${encodeURIComponent(next)}`}`);
}

/** Checks the one-time code; on success the account exists and the customer is signed in. */
export async function verifyOtp(_previous: OtpState, formData: FormData): Promise<OtpState> {
  const id = String(formData.get("id") ?? "");
  const code = String(formData.get("code") ?? "").trim();
  if (!/^\d{4,8}$/.test(code)) {
    return { error: "Enter the full code we sent you." };
  }

  let token: string;
  try {
    const result = await verifyRegistration(id, code);
    if (!result.ok) {
      return { error: result.error, closed: result.closed };
    }
    token = result.token;
  } catch (error) {
    console.error(error);
    return { error: SERVER_UNREACHABLE };
  }

  await startSession(token, true);
  return { redirectTo: safeRedirectPath(formData.get("next")) };
}

/** Sends a new code and returns fresh expiry / resend timers. */
export async function resendOtp(_previous: OtpResendState, formData: FormData): Promise<OtpResendState> {
  try {
    const result = await resendRegistrationCode(String(formData.get("id") ?? ""));
    return result.ok ? { verification: result.verification } : { error: result.error };
  } catch (error) {
    console.error(error);
    return { error: SERVER_UNREACHABLE };
  }
}

"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminToken, loginAdmin, revokeAdminSession } from "@/lib/api/admin-auth";
import { ADMIN_LOGIN_PATH, ADMIN_SESSION_COOKIE, ADMIN_SESSION_MAX_AGE, safeAdminRedirect } from "@/lib/admin-session";
import { isEmail } from "@/lib/validation";
import type { AdminLoginState } from "@/types/admin";

/** Validates the admin login form and signs the staff member in; the form then loads `next`. */
export async function adminLogin(_previous: AdminLoginState, formData: FormData): Promise<AdminLoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const remember = formData.get("remember") === "on";
  const values = { email, remember };

  const fieldErrors: AdminLoginState["fieldErrors"] = {};
  if (!email) {
    fieldErrors.email = "Enter your email address.";
  } else if (!isEmail(email)) {
    fieldErrors.email = "Enter a valid email address.";
  }
  if (!password) {
    fieldErrors.password = "Enter your password.";
  }
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, values };
  }

  try {
    const result = await loginAdmin({ email, password });
    if (!result.ok) {
      return { error: result.error, values };
    }
    (await cookies()).set(ADMIN_SESSION_COOKIE, result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      ...(remember ? { maxAge: ADMIN_SESSION_MAX_AGE } : {}),
    });
  } catch (error) {
    console.error(error);
    return { error: "We couldn't reach the server. Please try again in a moment.", values };
  }

  return { redirectTo: safeAdminRedirect(formData.get("next")) };
}

/** Ends the admin session and returns to the admin login page. */
export async function adminLogout() {
  const token = await getAdminToken();
  if (token) {
    await revokeAdminSession(token);
  }
  (await cookies()).delete(ADMIN_SESSION_COOKIE);
  redirect(ADMIN_LOGIN_PATH);
}

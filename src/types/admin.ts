import type { AuthFormState } from "@/types/auth";

/** Signed-in staff member as returned by the Laravel admin auth endpoints. */
export type AdminUser = {
  id: string;
  name: string;
  email: string;
  /** Role name from Laravel (e.g. "super_admin", "manager"); Laravel enforces permissions. */
  role: string;
};

export type AdminLoginField = "email" | "password";
export type AdminLoginState = AuthFormState<AdminLoginField, { email: string; remember: boolean }>;

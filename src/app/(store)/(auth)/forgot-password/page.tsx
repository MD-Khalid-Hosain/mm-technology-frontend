import type { Metadata } from "next";
import Link from "next/link";
import { LogIn } from "lucide-react";
import { AuthDivider, AuthShell, authOutlineButtonClass } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/PasswordResetForms";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Reset your MM Technology account password with a code sent to your mobile.",
  alternates: { canonical: "/forgot-password" },
  robots: { index: false, follow: true },
};

/** Forgot password, step 1. Step 2 (code) and step 3 (new password) live at /forgot-password/{id}. */
export default function ForgotPasswordPage() {
  return (
    <AuthShell
      crumb="Forgot Password"
      panelTitle="Locked out? We've got you"
      panelText="Confirm a code sent to your mobile, choose a new password and you're back in."
      title="Forgot Password"
      subtitle="Enter the mobile number or email address of your account."
    >
      <ForgotPasswordForm />
      <AuthDivider>Remembered your password?</AuthDivider>
      <Link href="/login" className={authOutlineButtonClass}>
        <LogIn className="h-4 w-4" strokeWidth={2.5} aria-hidden />
        Back to Login
      </Link>
    </AuthShell>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import { AuthDivider, AuthShell, AuthTerms, authOutlineButtonClass } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Account Login",
  description: "Log in to your MM Technology account to track orders, save your wishlist and check out faster.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <AuthShell
      crumb="Account Login"
      panelTitle="Welcome back to MM Technology"
      panelText="Log in to shop faster and keep everything in one place."
      title="Account Login"
      subtitle="Log in with your mobile number or email address."
    >
      <LoginForm />
      <AuthDivider>New to MM Technology?</AuthDivider>
      <Link href="/register" className={authOutlineButtonClass}>
        <UserPlus className="h-4 w-4" strokeWidth={2.5} aria-hidden />
        Create an Account
      </Link>
      <AuthTerms action="logging in" />
    </AuthShell>
  );
}

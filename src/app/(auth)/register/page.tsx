import type { Metadata } from "next";
import Link from "next/link";
import { LogIn } from "lucide-react";
import { AuthDivider, AuthShell, AuthTerms, authOutlineButtonClass } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create your MM Technology account to track orders, save your wishlist and check out faster.",
  alternates: { canonical: "/register" },
  robots: { index: false, follow: true },
};

export default function RegisterPage() {
  return (
    <AuthShell
      crumb="Create Account"
      panelTitle="Join MM Technology"
      panelText="Create your free account in under a minute."
      title="Create Account"
      subtitle="Fill in your details to create your MM Technology account."
    >
      <RegisterForm />
      <AuthDivider>Already have an account?</AuthDivider>
      <Link href="/login" className={authOutlineButtonClass}>
        <LogIn className="h-4 w-4" strokeWidth={2.5} aria-hidden />
        Login
      </Link>
      <AuthTerms action="creating an account" />
    </AuthShell>
  );
}

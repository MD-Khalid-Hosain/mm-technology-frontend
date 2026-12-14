import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { AuthShell, authOutlineButtonClass } from "@/components/auth/AuthShell";
import { FormAlert } from "@/components/auth/AuthFields";
import { OtpForm } from "@/components/auth/OtpForm";
import { OtpSkeleton } from "@/components/auth/OtpSkeleton";
import { NewPasswordForm } from "@/components/auth/PasswordResetForms";
import { SignedInRedirect } from "@/components/auth/SignedInRedirect";
import { getCurrentSession } from "@/lib/api/account";
import { DEV_OTP_CODE, getPasswordReset } from "@/lib/api/auth";
import { usesDevMock } from "@/lib/api/config";
import { safeRedirectPath } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Reset Password",
  robots: { index: false, follow: false },
};

/*
 * Steps 2 and 3 of a password reset (/forgot-password/{reset id}): the code
 * from the SMS, then the new password once the code is confirmed. The page
 * frame is static; the reset (masked phone, timers, verified) streams in.
 */
export default function ResetPasswordPage({ params, searchParams }: PageProps<"/forgot-password/[id]">) {
  return (
    <AuthShell
      crumb="Reset Password"
      panelTitle="Locked out? We've got you"
      panelText="Confirm a code sent to your mobile, choose a new password and you're back in."
      title="Reset your password"
      subtitle="Confirm the code we sent you, then choose a new password."
    >
      <Suspense fallback={<OtpSkeleton />}>
        <ResetPanel params={params} searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function ResetPanel({ params, searchParams }: Pick<PageProps<"/forgot-password/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const reset = await getPasswordReset(id);

  if (!reset && (await getCurrentSession())) {
    // Saving the new password closes the reset and signs the customer in.
    // Setting the session cookie re-renders this page before the form can redirect, so do it here.
    const next = (await searchParams).next;
    return (
      <SignedInRedirect
        to={safeRedirectPath(next ?? "/user")}
        message={`Your password has been changed and you’re signed in. Taking you ${next ? "back" : "to your account"}…`}
      />
    );
  }

  if (!reset) {
    return (
      <div className="mt-6 space-y-5">
        <FormAlert message="This reset link has expired or has already been used. Please request a new code." />
        <Link href="/forgot-password" className={authOutlineButtonClass}>
          <RotateCcw className="h-4 w-4" strokeWidth={2.5} aria-hidden />
          Start over
        </Link>
      </div>
    );
  }

  if (reset.verified) {
    return <NewPasswordForm reset={reset} />;
  }

  return (
    <OtpForm kind="password-reset" verification={reset} devCode={usesDevMock("auth") ? DEV_OTP_CODE : undefined} />
  );
}

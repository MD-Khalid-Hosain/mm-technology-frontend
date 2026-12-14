import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { AuthShell, authOutlineButtonClass } from "@/components/auth/AuthShell";
import { FormAlert } from "@/components/auth/AuthFields";
import { OtpForm } from "@/components/auth/OtpForm";
import { SignedInRedirect } from "@/components/auth/SignedInRedirect";
import { getCurrentSession } from "@/lib/api/account";
import { DEV_OTP_CODE, getPendingRegistration } from "@/lib/api/auth";
import { usesDevMock } from "@/lib/api/config";
import { safeRedirectPath } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Verify Your Phone",
  robots: { index: false, follow: false },
};

/*
 * Step 2 of registration (/register/otp/{verification id}). The page frame is
 * static; the pending registration (masked phone/email, timers) is request
 * data and streams in.
 */
export default function RegisterOtpPage({ params, searchParams }: PageProps<"/register/otp/[id]">) {
  return (
    <AuthShell
      crumb="Verify Phone"
      panelTitle="One last step"
      panelText="Confirm your mobile number to finish creating your MM Technology account."
      title="Verify your phone"
      subtitle="Almost done — enter the code we sent you."
    >
      <Suspense fallback={<OtpSkeleton />}>
        <OtpPanel params={params} searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function OtpPanel({ params, searchParams }: Pick<PageProps<"/register/otp/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const verification = await getPendingRegistration(id);

  if (!verification && (await getCurrentSession())) {
    // A correct code creates the account, closes the registration and signs the customer in.
    // Setting the session cookie re-renders this page before the form can redirect, so do it here.
    return <SignedInRedirect to={safeRedirectPath((await searchParams).next)} />;
  }

  if (!verification) {
    return (
      <div className="mt-6 space-y-5">
        <FormAlert message="This verification link has expired or is no longer valid. Please start your registration again." />
        <Link href="/register" className={authOutlineButtonClass}>
          <RotateCcw className="h-4 w-4" strokeWidth={2.5} aria-hidden />
          Start over
        </Link>
      </div>
    );
  }

  return <OtpForm verification={verification} devCode={usesDevMock("auth") ? DEV_OTP_CODE : undefined} />;
}

/** Same layout as OtpForm, so nothing jumps when it streams in. */
function OtpSkeleton() {
  const bar = "animate-pulse rounded bg-background motion-reduce:animate-none";
  return (
    <div className="mt-6" aria-hidden>
      <div className={`h-[46px] ${bar}`} />
      <div className={`mt-3 h-4 w-4/5 ${bar}`} />
      <div className={`mx-auto mt-6 h-5 w-40 ${bar}`} />
      <div className="mt-3 flex justify-center gap-3">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-12 w-11 rounded-md border border-border bg-white sm:h-[52px] sm:w-12" />
        ))}
      </div>
      <div className={`mt-5 h-11 ${bar}`} />
      <div className={`mx-auto mt-6 h-4 w-56 ${bar}`} />
      <div className={`mx-auto mt-3 h-4 w-40 ${bar}`} />
    </div>
  );
}

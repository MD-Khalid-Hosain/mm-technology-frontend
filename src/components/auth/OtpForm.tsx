"use client";

import { Suspense, useActionState, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, RotateCcw, ShieldCheck } from "lucide-react";
import { resendOtp, resendResetCode, verifyOtp, verifyResetCode } from "@/app/(store)/(auth)/actions";
import { FormAlert, NextField, SubmitButton } from "@/components/auth/AuthFields";
import { authOutlineButtonClass } from "@/components/auth/AuthShell";
import { useSignedInRedirect } from "@/lib/use-signed-in-redirect";
import type { OtpResendState, OtpState, PendingRegistration } from "@/types/auth";

/** "Expires in about 10 min" / "Expires in 45s". */
function expiryText(seconds: number) {
  return seconds >= 60 ? `Expires in about ${Math.ceil(seconds / 60)} min.` : `Expires in ${seconds}s.`;
}

/** What differs between the registration code and the password reset code. */
const kinds = {
  register: {
    verify: verifyOtp,
    resend: resendOtp,
    submitLabel: "Verify & Create Account",
    startOverHref: "/register",
    startOverPrompt: "Wrong details?",
  },
  "password-reset": {
    verify: verifyResetCode,
    resend: resendResetCode,
    submitLabel: "Verify Code",
    startOverHref: "/forgot-password",
    startOverPrompt: "Wrong account?",
  },
};

/**
 * The one-time code sent to the customer's mobile (and email): step 2 of
 * registration, or of a password reset. One real input sits over the digit
 * boxes, so paste, SMS autofill (autocomplete="one-time-code") and backspace
 * all work natively.
 */
export function OtpForm({
  kind = "register",
  verification,
  devCode,
}: {
  kind?: keyof typeof kinds;
  verification: PendingRegistration;
  devCode?: string;
}) {
  const config = kinds[kind];
  const [state, verifyAction, verifying] = useActionState<OtpState, FormData>(config.verify, {});
  const [resendState, resendAction, resending] = useActionState<OtpResendState, FormData>(config.resend, {});
  const length = verification.codeLength;
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  useSignedInRedirect(state.redirectTo);

  const [code, setCode] = useState("");
  const [focused, setFocused] = useState(false);
  // Countdowns: seconds elapsed since the timers last (re)started.
  const [timers, setTimers] = useState({ expiresIn: verification.expiresIn, resendIn: verification.resendIn });
  const [elapsed, setElapsed] = useState(0);
  const [seenState, setSeenState] = useState(state);
  const [seenResend, setSeenResend] = useState(resendState);
  // Only the latest outcome is shown: a successful resend clears an old "wrong code".
  const [message, setMessage] = useState<string | undefined>();

  // A failed attempt clears the boxes for a fresh try.
  if (state !== seenState) {
    setSeenState(state);
    setMessage(state.error);
    if (state.error) {
      setCode("");
    }
  }
  // A new code restarts both countdowns.
  if (resendState !== seenResend) {
    setSeenResend(resendState);
    setMessage(resendState.error);
    if (resendState.verification) {
      setTimers({ expiresIn: resendState.verification.expiresIn, resendIn: resendState.verification.resendIn });
      setElapsed(0);
      setCode("");
    }
  }

  useEffect(() => {
    const start = performance.now();
    const timer = window.setInterval(() => setElapsed(Math.floor((performance.now() - start) / 1000)), 500);
    return () => window.clearInterval(timer);
  }, [timers]);

  useEffect(() => {
    if ((state.error && !state.closed) || resendState.verification) {
      inputRef.current?.focus();
    }
  }, [state, resendState]);

  const expiresLeft = Math.max(0, timers.expiresIn - elapsed);
  const resendLeft = Math.max(0, timers.resendIn - elapsed);
  const resent = Boolean(resendState.verification) && !resendState.error;

  if (state.closed) {
    return (
      <div className="mt-6 space-y-5">
        <FormAlert message={state.error} />
        <Link href={config.startOverHref} className={authOutlineButtonClass}>
          <RotateCcw className="h-4 w-4" strokeWidth={2.5} aria-hidden />
          Start over
        </Link>
      </div>
    );
  }

  const sentTo = verification.email ? "your mobile & email address" : "your mobile";

  return (
    <div className="mt-6">
      <p
        role="status"
        className="flex items-start gap-2 rounded-md border border-success/25 bg-success/5 px-3.5 py-3 text-sm text-success"
      >
        <CheckCircle2 className="mt-px h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
        {resent ? `A new code has been sent to ${sentTo}.` : `A code has been sent to ${sentTo}.`}
      </p>

      <p className="mt-3 text-[13px] text-muted">
        Code sent to <strong className="font-semibold text-foreground">{verification.phone}</strong>
        {verification.email && (
          <>
            {" "}
            and <strong className="font-semibold text-foreground">{verification.email}</strong>
          </>
        )}
        .{" "}
        {expiresLeft > 0 ? expiryText(expiresLeft) : <span className="text-danger">This code has expired.</span>}
      </p>

      {devCode && (
        <p className="mt-2 rounded border border-dashed border-brand-gold bg-brand-gold/10 px-3 py-1.5 text-xs text-foreground">
          Development mode (no API connected): use code <strong>{devCode}</strong>.
        </p>
      )}

      <form ref={formRef} action={verifyAction} noValidate className="mt-6 space-y-5">
        <input type="hidden" name="id" value={verification.id} />
        <Suspense fallback={null}>
          <NextField />
        </Suspense>

        <FormAlert message={message} />

        <div className="text-center">
          <label htmlFor={inputId} className="text-sm font-semibold text-foreground">
            Enter the {length}-digit code
          </label>
          <div className="relative mx-auto mt-3 w-fit">
            <div className="flex gap-3" aria-hidden>
              {Array.from({ length }, (_, index) => {
                const active = focused && (index === code.length || (code.length === length && index === length - 1));
                return (
                  <span
                    key={index}
                    className={`flex h-12 w-11 items-center justify-center rounded-md border bg-white text-xl font-bold text-foreground transition-colors sm:h-[52px] sm:w-12 ${
                      active
                        ? "border-primary ring-2 ring-primary/25"
                        : message
                          ? "border-danger/60"
                          : "border-border"
                    }`}
                  >
                    {code[index] ?? ""}
                  </span>
                );
              })}
            </div>
            <input
              ref={inputRef}
              id={inputId}
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={length}
              autoFocus
              value={code}
              aria-invalid={message ? true : undefined}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              // Keep the caret at the end so typing always fills the next box.
              onSelect={(event) => {
                const input = event.currentTarget;
                input.setSelectionRange(input.value.length, input.value.length);
              }}
              onChange={(event) => {
                const next = event.target.value.replace(/\D/g, "").slice(0, length);
                setCode(next);
                if (next.length === length && next !== code) {
                  // Full code typed, pasted or autofilled: submit straight away.
                  requestAnimationFrame(() => formRef.current?.requestSubmit());
                }
              }}
              className="absolute inset-0 h-full w-full cursor-text appearance-none bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
            />
          </div>
        </div>

        <SubmitButton
          pending={verifying || Boolean(state.redirectTo)}
          icon={<ShieldCheck className="h-4 w-4" strokeWidth={2.5} aria-hidden />}
          label={config.submitLabel}
          pendingLabel="Verifying…"
        />
      </form>

      <form action={resendAction} className="mt-6 text-center text-sm text-muted">
        <input type="hidden" name="id" value={verification.id} />
        Didn&apos;t get the code?{" "}
        {resendLeft > 0 ? (
          <span className="text-[13px]" aria-live="off">
            Resend available in {resendLeft}s
          </span>
        ) : (
          <button
            type="submit"
            disabled={resending}
            className="font-semibold text-primary hover:underline disabled:cursor-wait disabled:opacity-70"
          >
            {resending ? "Sending…" : "Resend code"}
          </button>
        )}
      </form>

      <p className="mt-3 text-center text-sm text-muted">
        {config.startOverPrompt}{" "}
        <Link href={config.startOverHref} className="font-semibold text-primary hover:underline">
          Start over
        </Link>
      </p>
    </div>
  );
}

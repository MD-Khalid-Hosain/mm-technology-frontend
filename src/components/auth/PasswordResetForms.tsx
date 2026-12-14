"use client";

import { Suspense, useActionState, useEffect, useId, useRef } from "react";
import Link from "next/link";
import { CheckCircle2, KeyRound, RotateCcw, Send } from "lucide-react";
import { forgotPassword, setNewPassword } from "@/app/(store)/(auth)/actions";
import { FormAlert, NextField, PasswordField, SubmitButton, TextField } from "@/components/auth/AuthFields";
import { authOutlineButtonClass } from "@/components/auth/AuthShell";
import { useSignedInRedirect } from "@/lib/use-signed-in-redirect";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/validation";
import type { ForgotPasswordState, NewPasswordState, PasswordReset } from "@/types/auth";

/** Forgot password, step 1: the mobile number or email of the account. */
export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState<ForgotPasswordState, FormData>(forgotPassword, {});
  const id = useId();
  const loginRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.fieldErrors?.login || state.error) {
      loginRef.current?.focus();
    }
  }, [state]);

  return (
    <form action={formAction} noValidate className="mt-6 space-y-5">
      <Suspense fallback={null}>
        <NextField />
      </Suspense>

      <FormAlert message={state.error} />

      <TextField
        id={`${id}-login`}
        inputRef={loginRef}
        label="Mobile Number / Email"
        name="login"
        type="text"
        inputMode="email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        autoFocus
        defaultValue={state.values?.login}
        placeholder="01XXXXXXXXX or you@example.com"
        hint="We'll send a code to the mobile number on your account."
        error={state.fieldErrors?.login}
      />

      <SubmitButton
        pending={pending}
        icon={<Send className="h-4 w-4" strokeWidth={2.5} aria-hidden />}
        label="Send Code"
        pendingLabel="Sending code…"
      />
    </form>
  );
}

/** Forgot password, step 3: the new password, once the code is confirmed. Signs the customer in. */
export function NewPasswordForm({ reset }: { reset: PasswordReset }) {
  const [state, formAction, pending] = useActionState<NewPasswordState, FormData>(setNewPassword, {});
  const id = useId();
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmationRef = useRef<HTMLInputElement>(null);
  useSignedInRedirect(state.redirectTo);

  useEffect(() => {
    if (state.fieldErrors?.passwordConfirmation && !state.fieldErrors.password) {
      confirmationRef.current?.focus();
    } else if (state.fieldErrors?.password || (state.error && !state.closed)) {
      passwordRef.current?.focus();
    }
  }, [state]);

  if (state.closed) {
    return (
      <div className="mt-6 space-y-5">
        <FormAlert message={state.error} />
        <Link href="/forgot-password" className={authOutlineButtonClass}>
          <RotateCcw className="h-4 w-4" strokeWidth={2.5} aria-hidden />
          Start over
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <p
        role="status"
        className="flex items-start gap-2 rounded-md border border-success/25 bg-success/5 px-3.5 py-3 text-sm text-success"
      >
        <CheckCircle2 className="mt-px h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
        <span>
          Code confirmed for <strong className="font-semibold">{reset.phone}</strong>. Choose a new password.
        </span>
      </p>

      <form action={formAction} noValidate className="mt-6 space-y-5">
        <input type="hidden" name="id" value={reset.id} />
        <Suspense fallback={null}>
          <NextField />
        </Suspense>

        <FormAlert message={state.error} />

        <PasswordField
          id={`${id}-password`}
          inputRef={passwordRef}
          label="New Password"
          name="password"
          autoComplete="new-password"
          autoFocus
          maxLength={PASSWORD_MAX_LENGTH}
          placeholder="Enter a new password"
          hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
          error={state.fieldErrors?.password}
        />

        <PasswordField
          id={`${id}-confirmation`}
          inputRef={confirmationRef}
          label="Confirm New Password"
          name="passwordConfirmation"
          autoComplete="new-password"
          maxLength={PASSWORD_MAX_LENGTH}
          placeholder="Repeat the new password"
          error={state.fieldErrors?.passwordConfirmation}
        />

        <SubmitButton
          pending={pending || Boolean(state.redirectTo)}
          icon={<KeyRound className="h-4 w-4" strokeWidth={2.5} aria-hidden />}
          label="Save Password & Login"
          pendingLabel="Saving…"
        />
      </form>
    </div>
  );
}

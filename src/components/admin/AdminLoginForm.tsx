"use client";

import { Suspense, useActionState, useEffect, useId, useRef } from "react";
import { LogIn } from "lucide-react";
import { adminLogin } from "@/app/admin/actions";
import { FormAlert, NextField, PasswordField, SubmitButton, TextField } from "@/components/auth/AuthFields";
import { useSignedInRedirect } from "@/lib/use-signed-in-redirect";
import type { AdminLoginState } from "@/types/admin";

/** Staff login: email + password, handled by a Server Action. */
export function AdminLoginForm() {
  const [state, formAction, pending] = useActionState<AdminLoginState, FormData>(adminLogin, {});
  const id = useId();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  useSignedInRedirect(state.redirectTo);

  // After a failed attempt, move focus to the field that needs fixing.
  useEffect(() => {
    if (state.fieldErrors?.email) {
      emailRef.current?.focus();
    } else if (state.fieldErrors?.password || state.error) {
      passwordRef.current?.focus();
    }
  }, [state]);

  return (
    <form action={formAction} noValidate className="space-y-5">
      <Suspense fallback={null}>
        <NextField />
      </Suspense>

      <FormAlert message={state.error} />

      <TextField
        id={`${id}-email`}
        inputRef={emailRef}
        label="Email Address"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        autoFocus
        defaultValue={state.values?.email}
        placeholder="you@mmtechnology.com.bd"
        error={state.fieldErrors?.email}
      />

      <PasswordField
        id={`${id}-password`}
        inputRef={passwordRef}
        label="Password"
        name="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        error={state.fieldErrors?.password}
      />

      <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          name="remember"
          defaultChecked={state.values?.remember ?? false}
          className="h-4 w-4 cursor-pointer rounded border-border accent-primary"
        />
        Keep me signed in on this device
      </label>

      <SubmitButton
        pending={pending || Boolean(state.redirectTo)}
        icon={<LogIn className="h-4 w-4" strokeWidth={2.5} aria-hidden />}
        label="Sign In"
        pendingLabel="Signing in…"
      />
    </form>
  );
}

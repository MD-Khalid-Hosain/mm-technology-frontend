"use client";

import { Suspense, useActionState, useEffect, useId, useRef } from "react";
import Link from "next/link";
import { LogIn } from "lucide-react";
import { login } from "@/app/(store)/(auth)/actions";
import { FormAlert, NextField, PasswordField, SubmitButton, TextField } from "@/components/auth/AuthFields";
import { useSignedInRedirect } from "@/lib/use-signed-in-redirect";
import type { LoginState } from "@/types/auth";

/** Customer login: mobile number or email + password, handled by a Server Action. */
export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, {});
  const id = useId();
  const loginRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  useSignedInRedirect(state.redirectTo);

  // After a failed attempt, move focus to the field that needs fixing.
  useEffect(() => {
    // Wrong credentials clear the password, so the customer retypes it there.
    if (state.fieldErrors?.login) {
      loginRef.current?.focus();
    } else if (state.fieldErrors?.password || state.error) {
      passwordRef.current?.focus();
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
        defaultValue={state.values?.login}
        placeholder="01XXXXXXXXX or you@example.com"
        error={state.fieldErrors?.login}
      />

      <PasswordField
        id={`${id}-password`}
        inputRef={passwordRef}
        label="Password"
        name="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        error={state.fieldErrors?.password}
        labelAside={
          <Link href="/forgot-password" className="text-xs font-semibold text-primary hover:underline sm:text-sm">
            Forgot password?
          </Link>
        }
      />

      <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          name="remember"
          defaultChecked={state.values?.remember ?? true}
          className="h-4 w-4 cursor-pointer rounded border-border accent-primary"
        />
        Keep me logged in
      </label>

      <SubmitButton
        pending={pending || Boolean(state.redirectTo)}
        icon={<LogIn className="h-4 w-4" strokeWidth={2.5} aria-hidden />}
        label="Login"
        pendingLabel="Logging in…"
      />
    </form>
  );
}

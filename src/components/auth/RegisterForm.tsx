"use client";

import { Suspense, useActionState, useEffect, useId } from "react";
import { UserPlus } from "lucide-react";
import { register } from "@/app/(store)/(auth)/actions";
import { FormAlert, NextField, PasswordField, SubmitButton, TextField } from "@/components/auth/AuthFields";
import { PASSWORD_MIN_LENGTH } from "@/lib/validation";
import type { RegisterField, RegisterState } from "@/types/auth";

/** Order in which fields are checked for the first error to focus. */
const FIELD_ORDER: RegisterField[] = ["name", "phone", "email", "password", "passwordConfirmation"];

/** New customer account: name, mobile, email and password, handled by a Server Action. */
export function RegisterForm() {
  const [state, formAction, pending] = useActionState<RegisterState, FormData>(register, {});
  const id = useId();
  const errors = state.fieldErrors ?? {};

  // After a failed attempt, move focus to the first field that needs fixing.
  useEffect(() => {
    const first = FIELD_ORDER.find((field) => state.fieldErrors?.[field]);
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus();
    }
  }, [state, id]);

  return (
    <form action={formAction} noValidate className="mt-6 space-y-5">
      <Suspense fallback={null}>
        <NextField />
      </Suspense>

      <FormAlert message={state.error} />

      <TextField
        id={`${id}-name`}
        label="Full Name"
        name="name"
        type="text"
        autoComplete="name"
        autoCapitalize="words"
        maxLength={60}
        defaultValue={state.values?.name}
        placeholder="Enter your full name"
        error={errors.name}
      />

      <TextField
        id={`${id}-phone`}
        label="Mobile Number"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        defaultValue={state.values?.phone}
        placeholder="01XXXXXXXXX"
        error={errors.phone}
      />

      <TextField
        id={`${id}-email`}
        label="Email Address"
        name="email"
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={state.values?.email}
        placeholder="you@example.com"
        error={errors.email}
      />

      <PasswordField
        id={`${id}-password`}
        label="Password"
        name="password"
        autoComplete="new-password"
        placeholder="Create a password"
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        error={errors.password}
      />

      <PasswordField
        id={`${id}-passwordConfirmation`}
        label="Repeat Password"
        name="passwordConfirmation"
        autoComplete="new-password"
        placeholder="Enter the password again"
        error={errors.passwordConfirmation}
      />

      <SubmitButton
        pending={pending}
        icon={<UserPlus className="h-4 w-4" strokeWidth={2.5} aria-hidden />}
        label="Create Account"
        pendingLabel="Sending verification code…"
      />
    </form>
  );
}

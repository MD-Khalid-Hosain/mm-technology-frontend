"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import Link from "next/link";
import { CheckCircle2, KeyRound, Save } from "lucide-react";
import { saveDeliveryAddress, saveProfile, updatePassword } from "@/app/(store)/user/actions";
import { FormAlert, PasswordField, SubmitButton, TextField } from "@/components/auth/AuthFields";
import { PASSWORD_MIN_LENGTH } from "@/lib/validation";
import type { Customer } from "@/types/auth";
import type { AddressState, DeliveryAddress, PasswordState, ProfileState } from "@/types/account";

const cancelClass =
  "flex h-11 items-center justify-center rounded-md border border-border px-5 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary";

/** After a failed save, focus the first field with an error. */
function useFocusFirstError(errors: Record<string, string | undefined> | undefined, order: string[], prefix: string) {
  useEffect(() => {
    const first = order.find((field) => errors?.[field]);
    if (first) {
      document.getElementById(`${prefix}-${first}`)?.focus();
    }
  }, [errors, order, prefix]);
}

const PROFILE_ORDER = ["name", "email"];

export function ProfileForm({ customer }: { customer: Customer }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(saveProfile, {});
  const id = useId();
  const errors = state.fieldErrors ?? {};
  useFocusFirstError(state.fieldErrors, PROFILE_ORDER, id);

  return (
    <form action={action} noValidate className="space-y-5">
      <FormAlert message={state.error} />
      <TextField
        id={`${id}-name`}
        label="Full Name"
        name="name"
        autoComplete="name"
        autoCapitalize="words"
        maxLength={60}
        defaultValue={state.values?.name ?? customer.name}
        error={errors.name}
      />
      <TextField
        id={`${id}-email`}
        label="Email Address"
        name="email"
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={state.values?.email ?? customer.email}
        error={errors.email}
      />
      <div>
        <p className="mb-1.5 text-sm font-semibold text-foreground">Mobile Number</p>
        <p className="flex h-11 items-center rounded-md border border-border bg-background px-3.5 text-sm text-muted">
          {customer.phone ?? "—"}
        </p>
        <p className="mt-1.5 text-xs text-muted">
          Your mobile number is verified and used to sign in. To change it, please contact our support team.
        </p>
      </div>
      <FormButtons pending={pending} label="Save Changes" />
    </form>
  );
}

const ADDRESS_ORDER = ["name", "phone", "district", "area", "address"];

export function AddressForm({ address, customer }: { address: DeliveryAddress | null; customer: Customer }) {
  const [state, action, pending] = useActionState<AddressState, FormData>(saveDeliveryAddress, {});
  const id = useId();
  const errors = state.fieldErrors ?? {};
  const initial = state.values ?? address;
  useFocusFirstError(state.fieldErrors, ADDRESS_ORDER, id);

  return (
    <form action={action} noValidate className="space-y-5">
      <FormAlert message={state.error} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id={`${id}-name`}
          label="Receiver's Name"
          name="name"
          autoComplete="name"
          maxLength={60}
          defaultValue={initial?.name ?? customer.name}
          error={errors.name}
        />
        <TextField
          id={`${id}-phone`}
          label="Mobile Number"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="01XXXXXXXXX"
          defaultValue={initial?.phone ?? customer.phone}
          error={errors.phone}
        />
        <TextField
          id={`${id}-district`}
          label="District / City"
          name="district"
          autoComplete="address-level2"
          maxLength={60}
          placeholder="e.g. Dhaka"
          defaultValue={initial?.district}
          error={errors.district}
        />
        <TextField
          id={`${id}-area`}
          label="Area / Thana"
          name="area"
          autoComplete="address-level3"
          maxLength={60}
          placeholder="e.g. Mirpur"
          defaultValue={initial?.area}
          error={errors.area}
        />
      </div>
      <TextField
        id={`${id}-address`}
        label="Full Address"
        name="address"
        autoComplete="street-address"
        maxLength={200}
        placeholder="House, road, block / village"
        defaultValue={initial?.address}
        error={errors.address}
      />
      <FormButtons pending={pending} label="Save Address" />
    </form>
  );
}

const PASSWORD_ORDER = ["currentPassword", "password", "passwordConfirmation"];

export function PasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(updatePassword, {});
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state.fieldErrors ?? {};
  useFocusFirstError(state.fieldErrors, PASSWORD_ORDER, id);

  // Clear the fields once the password has changed.
  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={action} noValidate className="space-y-5">
      {state.success && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-md border border-success/25 bg-success/5 px-3.5 py-3 text-sm text-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
          {state.success}
        </p>
      )}
      <FormAlert message={state.error} />
      <PasswordField
        id={`${id}-currentPassword`}
        label="Current Password"
        name="currentPassword"
        autoComplete="current-password"
        error={errors.currentPassword}
      />
      <PasswordField
        id={`${id}-password`}
        label="New Password"
        name="password"
        autoComplete="new-password"
        hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
        error={errors.password}
      />
      <PasswordField
        id={`${id}-passwordConfirmation`}
        label="Repeat New Password"
        name="passwordConfirmation"
        autoComplete="new-password"
        error={errors.passwordConfirmation}
      />
      <div className="sm:max-w-56">
        <SubmitButton
          pending={pending}
          icon={<KeyRound className="h-4 w-4" strokeWidth={2.5} aria-hidden />}
          label="Change Password"
          pendingLabel="Saving…"
        />
      </div>
    </form>
  );
}

function FormButtons({ pending, label }: { pending: boolean; label: string }) {
  return (
    <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
      <Link href="/user/profile" className={cancelClass}>
        Cancel
      </Link>
      <div className="sm:w-48">
        <SubmitButton
          pending={pending}
          icon={<Save className="h-4 w-4" strokeWidth={2.5} aria-hidden />}
          label={label}
          pendingLabel="Saving…"
        />
      </div>
    </div>
  );
}

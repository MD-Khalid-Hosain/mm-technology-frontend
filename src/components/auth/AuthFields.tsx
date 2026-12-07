"use client";

import { useState, type InputHTMLAttributes, type ReactNode, type Ref } from "react";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";

const inputClass =
  "h-11 w-full rounded-md border bg-white px-3.5 text-sm text-foreground outline-none transition-shadow placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/25";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  id: string;
  label: string;
  error?: string;
  /** Guidance under the field, replaced by the error when there is one. */
  hint?: string;
  /** Rendered at the right of the label row, e.g. "Forgot password?". */
  labelAside?: ReactNode;
  inputRef?: Ref<HTMLInputElement>;
};

/** Labelled text input with error and hint text wired up for screen readers. */
export function TextField({ id, label, error, hint, labelAside, inputRef, className = "", ...props }: FieldProps) {
  return (
    <div>
      <FieldLabel htmlFor={id} label={label} aside={labelAside} />
      <input
        ref={inputRef}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? `${id}-message` : undefined}
        className={`${inputClass} ${error ? "border-danger" : "border-border"} ${className}`}
        {...props}
      />
      <FieldMessage id={`${id}-message`} error={error} hint={hint} />
    </div>
  );
}

/** Password input with a show/hide toggle. */
export function PasswordField({ id, label, error, hint, labelAside, inputRef, ...props }: FieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <FieldLabel htmlFor={id} label={label} aside={labelAside} />
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-message` : undefined}
          className={`${inputClass} pr-11 ${error ? "border-danger" : "border-border"}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted transition-colors hover:text-primary focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary"
        >
          {visible ? (
            <EyeOff className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
          ) : (
            <Eye className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
          )}
        </button>
      </div>
      <FieldMessage id={`${id}-message`} error={error} hint={hint} />
    </div>
  );
}

function FieldLabel({ htmlFor, label, aside }: { htmlFor: string; label: string; aside?: ReactNode }) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-3">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-foreground">
        {label}
      </label>
      {aside}
    </div>
  );
}

function FieldMessage({ id, error, hint }: { id: string; error?: string; hint?: string }) {
  if (error) {
    return (
      <p id={id} className="mt-1.5 text-xs font-medium text-danger">
        {error}
      </p>
    );
  }
  return hint ? (
    <p id={id} className="mt-1.5 text-xs text-muted">
      {hint}
    </p>
  ) : null;
}

/** Form-level error (wrong credentials, server unreachable). */
export function FormAlert({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-md border border-danger/25 bg-danger/5 px-3.5 py-3 text-sm text-danger"
    >
      <AlertCircle className="mt-px h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
      {message}
    </p>
  );
}

export function SubmitButton({
  pending,
  icon,
  label,
  pendingLabel,
}: {
  pending: boolean;
  icon: ReactNode;
  label: string;
  pendingLabel: string;
}) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-bold text-white transition-colors hover:bg-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-80"
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" strokeWidth={2.5} aria-hidden />
      ) : (
        icon
      )}
      {pending ? pendingLabel : label}
    </button>
  );
}

/**
 * Carries ?next=/path through the form so the customer returns where they
 * were. Render inside <Suspense> so the rest of the form prerenders.
 */
export function NextField() {
  const next = useSearchParams().get("next");
  return next ? <input type="hidden" name="next" value={next} /> : null;
}

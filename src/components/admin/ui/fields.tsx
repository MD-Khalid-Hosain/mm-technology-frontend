import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { ChevronDown } from "lucide-react";
import { cx } from "./cx";

/*
 * Admin form controls. Each takes an `id`; Field wires the label, hint and
 * error to it (aria-describedby / aria-invalid). No client state, so they
 * work in server and client components alike.
 */

export const controlClass =
  "w-full rounded-md border bg-white text-sm text-foreground outline-none transition-shadow placeholder:text-muted/65 focus:border-primary focus:ring-2 focus:ring-primary/25 disabled:cursor-not-allowed disabled:bg-background disabled:text-muted";

type FieldMeta = {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
};

const messageId = (id: string) => `${id}-message`;

function describe({ id, hint, error }: Pick<FieldMeta, "id" | "hint" | "error">) {
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error || hint ? messageId(id) : undefined,
  } as const;
}

export function Field({
  id,
  label,
  hint,
  error,
  required,
  className,
  children,
}: FieldMeta & { className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-foreground">
        {label}
        {required ? (
          <span className="ml-0.5 text-danger" aria-hidden>
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p id={messageId(id)} className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId(id)} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function TextInput({
  id,
  label,
  hint,
  error,
  required,
  prefix,
  suffix,
  className,
  ...props
}: FieldMeta & {
  /** Fixed text inside the left edge, e.g. "৳". */
  prefix?: ReactNode;
  suffix?: ReactNode;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "prefix">) {
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <div className="relative">
        {prefix ? (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-sm text-muted">
            {prefix}
          </span>
        ) : null}
        <input
          id={id}
          required={required}
          className={cx(
            controlClass,
            "h-10",
            prefix ? "pl-8" : "pl-3.5",
            suffix ? "pr-12" : "pr-3.5",
            error ? "border-danger" : "border-border",
          )}
          {...describe({ id, hint, error })}
          {...props}
        />
        {suffix ? (
          <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-sm text-muted">
            {suffix}
          </span>
        ) : null}
      </div>
    </Field>
  );
}

export function Textarea({
  id,
  label,
  hint,
  error,
  required,
  className,
  rows = 4,
  ...props
}: FieldMeta & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id">) {
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <textarea
        id={id}
        rows={rows}
        required={required}
        className={cx(controlClass, "px-3.5 py-2.5 leading-relaxed", error ? "border-danger" : "border-border")}
        {...describe({ id, hint, error })}
        {...props}
      />
    </Field>
  );
}

export type SelectOption = { value: string; label: string };

/** Native select restyled; `placeholder` adds an empty first option. */
export function SelectControl({
  options,
  placeholder,
  error,
  className,
  ...props
}: { options: SelectOption[]; placeholder?: string; error?: boolean } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={cx("relative", className)}>
      <select
        className={cx(controlClass, "h-10 appearance-none pl-3.5 pr-9", error ? "border-danger" : "border-border")}
        {...props}
      >
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        strokeWidth={2.25}
        aria-hidden
      />
    </div>
  );
}

export function Select({
  id,
  label,
  hint,
  error,
  required,
  className,
  ...props
}: FieldMeta & { options: SelectOption[]; placeholder?: string } & Omit<
    SelectHTMLAttributes<HTMLSelectElement>,
    "id"
  >) {
  return (
    <Field id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <SelectControl id={id} required={required} error={Boolean(error)} {...describe({ id, hint, error })} {...props} />
    </Field>
  );
}

/** Checkbox with label and optional description to the right. */
export function Checkbox({
  id,
  label,
  description,
  className,
  ...props
}: {
  id: string;
  label: ReactNode;
  description?: ReactNode;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "type">) {
  return (
    <div className={cx("flex items-start gap-3", className)}>
      <input
        id={id}
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-border accent-primary"
        aria-describedby={description ? `${id}-description` : undefined}
        {...props}
      />
      <div className="min-w-0 text-sm leading-tight">
        <label htmlFor={id} className="cursor-pointer font-medium text-foreground">
          {label}
        </label>
        {description ? (
          <p id={`${id}-description`} className="mt-1 text-xs text-muted">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/** On/off toggle: a native checkbox with role="switch", so it posts with forms. */
export function Switch({
  id,
  label,
  description,
  className,
  ...props
}: {
  id: string;
  label: ReactNode;
  description?: ReactNode;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "type" | "role">) {
  return (
    <div className={cx("flex items-start justify-between gap-4", className)}>
      <div className="min-w-0 text-sm leading-tight">
        <label htmlFor={id} className="cursor-pointer font-medium text-foreground">
          {label}
        </label>
        {description ? (
          <p id={`${id}-description`} className="mt-1 text-xs text-muted">
            {description}
          </p>
        ) : null}
      </div>
      <span className="relative inline-flex h-6 w-11 shrink-0">
        <input
          id={id}
          type="checkbox"
          role="switch"
          className="peer absolute inset-0 z-10 cursor-pointer opacity-0 disabled:cursor-not-allowed"
          aria-describedby={description ? `${id}-description` : undefined}
          {...props}
        />
        <span
          aria-hidden
          className="pointer-events-none h-6 w-11 rounded-full bg-border transition-colors peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary peer-disabled:opacity-50"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5 motion-reduce:transition-none"
        />
      </span>
    </div>
  );
}

/** Settings-style block: title and help on the left, fields on the right (stacked below lg). */
export function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-4 border-b border-border py-6 first:pt-0 last:border-b-0 last:pb-0 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] lg:gap-8">
      <div>
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </div>
      <div className="grid gap-4">{children}</div>
    </div>
  );
}

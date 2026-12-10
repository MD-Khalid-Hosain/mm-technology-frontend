import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import Link from "next/link";
import { Loader2, type LucideIcon } from "lucide-react";
import { cx } from "./cx";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
export type ButtonSize = "sm" | "md";

const variants: Record<ButtonVariant, string> = {
  primary: "border-primary bg-primary text-white hover:border-navy hover:bg-navy",
  secondary: "border-border bg-white text-foreground hover:border-primary hover:text-primary",
  danger: "border-danger bg-danger text-white hover:border-[#991b1b] hover:bg-[#991b1b]",
  ghost: "border-transparent bg-transparent text-muted hover:bg-background hover:text-foreground",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 gap-1.5 px-3 text-sm",
  md: "h-10 gap-2 px-4 text-sm",
};

/** Class string for anything that should look like an admin button. */
export function buttonClass({
  variant = "primary",
  size = "md",
  className,
}: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cx(
    "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md border font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-55",
    variants[variant],
    sizes[size],
    className,
  );
}

type Common = { variant?: ButtonVariant; size?: ButtonSize; icon?: LucideIcon; children?: ReactNode };

function Inner({ icon: Icon, loading, children }: { icon?: LucideIcon; loading?: boolean; children?: ReactNode }) {
  return (
    <>
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" strokeWidth={2.25} aria-hidden />
      ) : Icon ? (
        <Icon className="h-4 w-4" strokeWidth={2.25} aria-hidden />
      ) : null}
      {children}
    </>
  );
}

export function Button({
  variant,
  size,
  icon,
  loading = false,
  className,
  children,
  type = "button",
  disabled,
  ...props
}: Common & { loading?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass({ variant, size, className })}
      {...props}
    >
      <Inner icon={icon} loading={loading}>
        {children}
      </Inner>
    </button>
  );
}

export function ButtonLink({ variant, size, icon, className, children, ...props }: Common & ComponentProps<typeof Link>) {
  return (
    <Link className={buttonClass({ variant, size, className })} {...props}>
      <Inner icon={icon}>{children}</Inner>
    </Link>
  );
}

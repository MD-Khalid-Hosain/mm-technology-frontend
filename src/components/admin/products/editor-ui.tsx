"use client";

import type { ButtonHTMLAttributes } from "react";
import { AlertCircle, type LucideIcon } from "lucide-react";
import { cx } from "@/components/admin/ui/cx";

let counter = 0;
/** Stable React key for rows added on the client. */
export const uid = () => `k${++counter}`;

/** Copy of `list` with the item at `from` moved to `to` (no-op when out of range). */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) {
    return list;
  }
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Small square icon button for row tools (move, remove). */
export function IconButton({
  icon: Icon,
  label,
  tone = "default",
  className,
  ...props
}: { icon: LucideIcon; label: string; tone?: "default" | "danger" } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted transition-colors disabled:pointer-events-none disabled:opacity-30",
        tone === "danger" ? "hover:bg-danger/5 hover:text-danger" : "hover:bg-background hover:text-foreground",
        className,
      )}
      {...props}
    >
      <Icon className="h-4 w-4" strokeWidth={2.25} aria-hidden />
    </button>
  );
}

/** Error for a whole section (specifications, FAQs…), marked for scroll-to-first-error. */
export function SectionError({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }
  return (
    <p
      id={id}
      data-form-error
      tabIndex={-1}
      className="mb-4 flex items-start gap-2 rounded-md border border-danger/25 bg-danger/5 px-3.5 py-2.5 text-sm font-medium text-danger outline-none"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
      {message}
    </p>
  );
}

/** Dashed "+ Add …" button under a list. */
export function AddButton({ icon: Icon, children, ...props }: { icon: LucideIcon } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-dashed border-border text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-primary/5"
      {...props}
    >
      <Icon className="h-4 w-4" strokeWidth={2.25} aria-hidden />
      {children}
    </button>
  );
}

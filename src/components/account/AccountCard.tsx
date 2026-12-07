import type { ReactNode } from "react";

/** White card used across the account pages: titled header + body. */
export function AccountCard({
  title,
  titleAs: Title = "h2",
  action,
  children,
  bodyClassName = "p-5 sm:p-6",
  className = "",
}: {
  title?: string;
  titleAs?: "h1" | "h2";
  /** Rendered at the right of the header, e.g. a "View all" link. */
  action?: ReactNode;
  children: ReactNode;
  bodyClassName?: string;
  className?: string;
}) {
  return (
    <section className={`overflow-hidden rounded-lg border border-border bg-white shadow-sm ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
          <Title className="text-lg font-semibold text-foreground">{title}</Title>
          {action}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

/** Account page heading row (pages without a titled card on top). */
export function AccountPageTitle({ title, text }: { title: string; text?: string }) {
  return (
    <div className="mb-4">
      <h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl">{title}</h1>
      {text && <p className="mt-1 text-sm text-muted">{text}</p>}
    </div>
  );
}

/** Pulsing placeholder card for an account page while its data streams in. */
export function AccountCardSkeleton({ className = "h-56" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`animate-pulse rounded-lg border border-border bg-white shadow-sm motion-reduce:animate-none ${className}`}
    />
  );
}

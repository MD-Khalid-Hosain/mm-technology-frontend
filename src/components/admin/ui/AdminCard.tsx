import type { ReactNode } from "react";
import { cx } from "./cx";

/** White panel used for every admin section, with an optional header row. */
export function AdminCard({
  title,
  description,
  actions,
  padded = true,
  className,
  children,
}: {
  title?: string;
  description?: ReactNode;
  actions?: ReactNode;
  /** false for edge-to-edge content such as tables. */
  padded?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cx("rounded-lg border border-border bg-white shadow-sm", className)}>
      {title ? (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-foreground">{title}</h2>
            {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
          </div>
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div className={padded ? "p-4 sm:p-5" : undefined}>{children}</div>
    </section>
  );
}

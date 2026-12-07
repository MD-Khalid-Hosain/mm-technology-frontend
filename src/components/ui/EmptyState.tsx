import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded border border-border bg-white px-4 py-12 text-center">
      <Icon className="h-10 w-10 text-muted" strokeWidth={1.5} aria-hidden />
      <p className="mt-3 text-base font-semibold text-foreground">{title}</p>
      {children ? <div className="mt-1 max-w-md text-sm text-muted">{children}</div> : null}
    </div>
  );
}

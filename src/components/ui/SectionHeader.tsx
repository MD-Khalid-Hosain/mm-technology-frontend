import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { sectionTitleClass } from "@/lib/typography";

type SectionHeaderProps = {
  title: string;
  /** id for aria-labelledby on the parent section. */
  titleId?: string;
  subtitle?: string;
  icon?: ReactNode;
  /** Rendered next to the title (e.g. countdown). */
  meta?: ReactNode;
  /** Rendered before “View All” (e.g. carousel controls). */
  actions?: ReactNode;
  viewAllHref?: string;
};

export function SectionHeader({
  title,
  titleId,
  subtitle,
  icon,
  meta,
  actions,
  viewAllHref,
}: SectionHeaderProps) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1.5">
        <div className="min-w-0">
          <h2 id={titleId} className={sectionTitleClass}>
            {icon}
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-0.5 hidden text-sm text-muted md:block">{subtitle}</p>
          ) : null}
        </div>
        {meta}
      </div>

      {actions || viewAllHref ? (
        <div className="flex shrink-0 items-center gap-1.5">
          {actions}
          {viewAllHref ? (
            <Link
              href={viewAllHref}
              className="flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-white px-3 text-xs font-medium text-muted transition-colors hover:border-primary/40 hover:text-primary md:text-sm"
            >
              View All
              <span className="sr-only"> {title}</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

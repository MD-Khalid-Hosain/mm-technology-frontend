import { ArrowRight } from "lucide-react";
import Link from "next/link";

type SectionHeaderProps = {
  title: string;
  subtitle?: string;
  accent?: "orange" | "default";
};

export function SectionHeader({
  title,
  subtitle,
  accent = "default",
}: SectionHeaderProps) {
  return (
    <div className="mb-3 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2
          className={`text-sm font-bold tracking-tight md:text-lg md:font-semibold ${
            accent === "orange" ? "text-navy" : "text-foreground"
          }`}
        >
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-0.5 hidden text-xs text-muted md:block md:text-sm">
            {subtitle}
          </p>
        ) : null}
      </div>

      <Link
        href="#"
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-white px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:border-primary/40 hover:text-primary md:text-sm"
      >
        View All
        <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
      </Link>
    </div>
  );
}
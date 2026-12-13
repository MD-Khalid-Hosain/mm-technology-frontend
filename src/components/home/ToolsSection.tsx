import Link from "next/link";
import { AirVent, Calculator, Laptop, MessageSquareWarning, type LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/Container";
import type { HomeTool, HomeToolIcon } from "@/data/homeTools";

const icons: Record<HomeToolIcon, LucideIcon> = {
  laptop: Laptop,
  complaint: MessageSquareWarning,
  ac: AirVent,
  emi: Calculator,
};

/** Shortcut tiles (Laptop Finder, complaints, calculators) above Featured Categories. */
export function ToolsSection({ tools }: { tools: HomeTool[] }) {
  if (tools.length === 0) {
    return null;
  }

  return (
    <section aria-label="Tools" className="pt-3 md:pt-5">
      <Container>
        <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4 lg:gap-4">
          {tools.map((tool) => {
            const Icon = icons[tool.icon];
            return (
              <li key={tool.id} className="min-w-0">
                <Link
                  href={tool.href}
                  className="group flex h-full items-center gap-2.5 rounded-lg border border-border bg-white p-2.5 shadow-sm transition hover:border-primary/40 hover:shadow-md sm:gap-3.5 sm:p-4 lg:px-5"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-orange-strong text-white transition-transform group-hover:scale-105 motion-reduce:transition-none sm:h-12 sm:w-12">
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2} aria-hidden />
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span className="block text-[13px] font-semibold text-foreground group-hover:text-primary sm:text-base">
                      {tool.title}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-muted sm:mt-1 sm:text-[13px]">{tool.subtitle}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

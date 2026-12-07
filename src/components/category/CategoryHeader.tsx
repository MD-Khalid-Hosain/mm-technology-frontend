import { Fragment } from "react";
import Link from "next/link";
import type { Category } from "@/types/category";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { categoryHref } from "@/lib/catalog";
import { formatBdt } from "@/lib/format";

type CategoryHeaderProps = {
  category: Category;
  trail: Category[];
  stats: { count: number; minPrice: number; maxPrice: number };
};

/** White intro band: breadcrumb, “… Price in Bangladesh”, intro text, sub-category links. */
export function CategoryHeader({ category, trail, stats }: CategoryHeaderProps) {
  const intro =
    category.description ??
    (stats.count > 0
      ? `Shop ${category.name} at MM Technology with prices from ${formatBdt(stats.minPrice)} to ${formatBdt(stats.maxPrice)}. Every product is genuine and comes with official warranty and after-sales support.`
      : `Explore ${category.name} at MM Technology. Genuine products with official warranty and after-sales support.`);

  return (
    <div className="border-b border-border bg-white">
      <Container className="py-3 md:py-4">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            ...trail.map((c) => ({ label: c.name, href: categoryHref(c) })),
          ]}
        />
        <h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl">
          {category.name} Price in Bangladesh
        </h1>
        <p className="mt-1.5 max-w-5xl text-[13px] leading-relaxed text-muted md:text-sm">
          {intro}
        </p>

        {category.children && category.children.length > 0 && (
          <nav aria-label={`${category.name} sub-categories`} className="mt-3">
            <ul className="flex flex-wrap items-center gap-y-1 text-[13px]">
              {category.children.map((child, index) => (
                <Fragment key={child.slug}>
                  {index > 0 && (
                    <li aria-hidden className="mx-2.5 h-3.5 w-px bg-border" />
                  )}
                  <li>
                    <Link href={categoryHref(child)} className="text-primary hover:underline">
                      {child.name}
                    </Link>
                  </li>
                </Fragment>
              ))}
            </ul>
          </nav>
        )}
      </Container>
    </div>
  );
}

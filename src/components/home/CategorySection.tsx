import Link from "next/link";
import type { FeaturedCategory } from "@/types/category";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Container } from "@/components/ui/Container";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { categoryHref } from "@/lib/catalog";

export function CategorySection({ categories }: { categories: FeaturedCategory[] }) {
  return (
    <section aria-labelledby="featured-categories-title" className="py-3 md:py-5">
      <Container>
        <SectionHeader
          title="Featured Categories"
          titleId="featured-categories-title"
          subtitle="Browse our most popular product categories"
        />

        {/* Below lg: two swipeable rows; lg+: 8 × 2 grid. */}
        <ul className="grid auto-cols-[calc((100%-1.125rem)/4.4)] grid-flow-col grid-rows-2 gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] sm:auto-cols-[calc((100%-3rem)/6.4)] sm:gap-2 lg:grid-flow-row lg:grid-cols-8 lg:grid-rows-none lg:gap-2.5 lg:overflow-visible lg:pb-0 [&::-webkit-scrollbar]:hidden">
          {categories.map((category) => (
            <li key={category.slug} className="min-w-0">
              <Link
                href={categoryHref(category)}
                className="flex aspect-square h-full flex-col items-center justify-center rounded border border-border bg-white px-1 py-2 text-center shadow-sm transition hover:border-primary/40 hover:shadow lg:aspect-auto lg:py-3"
              >
                <CategoryIcon name={category.icon} className="h-6 w-6 lg:h-7 lg:w-7" />
                <span className="mt-1.5 line-clamp-2 text-[11px] font-medium leading-tight text-foreground sm:text-xs lg:mt-2 lg:text-sm">
                  {category.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

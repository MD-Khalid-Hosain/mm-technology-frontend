import Link from "next/link";
import { featuredCategories } from "@/data/categories";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Container } from "@/components/ui/Container";
import { bodyLeadClass, homeSectionTitleClass } from "@/lib/typography";

export function CategorySection() {
  return (
    <section className="py-3 md:py-6">
      <Container>
        <div className="mb-3 hidden text-center md:block">
          <h2 className={`${homeSectionTitleClass} text-foreground`}>
            Featured Categories
          </h2>
          <p className={`mt-1 ${bodyLeadClass}`}>
            Browse our most popular product categories
          </p>
        </div>

        <div className="grid grid-cols-4 gap-1.5 sm:gap-2 md:gap-2.5 lg:grid-cols-8">
          {featuredCategories.map((category) => (
            <Link
              key={category.id}
              href="#"
              className="flex aspect-square flex-col items-center justify-center rounded border border-border bg-white px-1 py-2 text-center shadow-sm transition hover:border-primary/40 hover:shadow md:aspect-auto md:py-3"
            >
              <CategoryIcon name={category.icon} className="h-5 w-5 sm:h-6 sm:w-6 md:h-7 md:w-7" />
              <span className="mt-1 line-clamp-2 text-[10px] font-medium leading-tight text-foreground sm:text-xs md:mt-2 md:text-sm">
                {category.name}
              </span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
import Link from "next/link";
import { Suspense } from "react";
import { PackageX } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { CategoryHeader } from "@/components/category/CategoryHeader";
import { CategoryListing, CategoryListingSkeleton } from "@/components/category/CategoryListing";
import { CategorySeo } from "@/components/category/CategorySeo";
import { getCatalogYear, getCategoryStats, getProductsByCategory } from "@/lib/api/catalog";
import { categoryHref } from "@/lib/catalog";
import type { Category } from "@/types/category";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Category listing page, rendered by app/[...slug] for a category path. */
export async function CategoryPageView({
  category,
  trail,
  searchParams,
}: {
  category: Category;
  trail: Category[];
  searchParams: SearchParams;
}) {
  const [stats, allProducts, year] = await Promise.all([
    getCategoryStats(category.slug),
    getProductsByCategory(category.slug),
    getCatalogYear(),
  ]);

  // Bottom SEO text: in the product column, under the pagination (full width when there are no products).
  const seo = (
    <CategorySeo
      category={category}
      priceList={allProducts.slice(0, 10)}
      values={{ name: category.name, year, ...stats }}
    />
  );

  return (
    <>
      <CategoryHeader category={category} trail={trail} values={{ name: category.name, year, ...stats }} />

      <Container className="py-4 md:py-5">
        {stats.count === 0 ? (
          <>
            <EmptyState icon={PackageX} title="No products in this category yet">
              New stock is added regularly. Browse other categories or{" "}
              <Link href="/" className="font-medium text-primary hover:underline">
                return to the home page
              </Link>
              .
            </EmptyState>
            {seo}
          </>
        ) : (
          <Suspense fallback={<CategoryListingSkeleton footer={seo} />}>
            <CategoryListing
              slug={category.slug}
              basePath={categoryHref(category)}
              searchParams={searchParams}
              footer={seo}
            />
          </Suspense>
        )}
      </Container>
    </>
  );
}

/** Placeholder shaped like the category page; shown while a storefront URL resolves. */
export function CategoryPageSkeleton() {
  return (
    <>
      <p className="sr-only" role="status">
        Loading…
      </p>
      <div className="border-b border-border bg-white" aria-hidden>
        <Container className="py-3 md:py-4">
          <div className="mb-3 h-4 w-56 animate-pulse rounded bg-background motion-reduce:animate-none" />
          <div className="h-7 w-80 max-w-full animate-pulse rounded bg-background motion-reduce:animate-none" />
          <div className="mt-2.5 h-4 w-full max-w-3xl animate-pulse rounded bg-background motion-reduce:animate-none" />
          <div className="mt-1.5 h-4 w-2/3 max-w-xl animate-pulse rounded bg-background motion-reduce:animate-none" />
        </Container>
      </div>
      <Container className="py-4 md:py-5">
        <CategoryListingSkeleton />
      </Container>
    </>
  );
}

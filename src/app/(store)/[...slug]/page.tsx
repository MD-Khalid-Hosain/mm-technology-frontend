import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CategoryPageSkeleton, CategoryPageView } from "@/components/category/CategoryPageView";
import { ProductDetail } from "@/components/product/ProductDetail";
import { getAllStorefrontPaths, getCatalogYear, getCategoryStats, resolvePath } from "@/lib/api/catalog";
import { categoryHref, productHref } from "@/lib/catalog";
import { defaultCategoryDescription, defaultCategoryTitle, fillCategoryText } from "@/lib/category-seo";
import { defaultMetaDescription, fillSeoText } from "@/lib/product-seo";

/*
 * Root-level storefront URLs:
 *   /monitor/gaming-monitor  → category (full parent path)
 *   /msi-pro-mp243x          → product
 * Fixed routes such as /search take precedence over this catch-all.
 */

type Props = PageProps<"/[...slug]">;

export async function generateStaticParams() {
  const paths = await getAllStorefrontPaths();
  return paths.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const resolved = await resolvePath(slug);
  if (!resolved) {
    return { title: "Page not found" };
  }
  if (resolved.type === "product") {
    const { product } = resolved;
    // Admin meta text may use the same placeholders as the SEO block ({price}, {year}, …).
    const values = { ...product, year: await getCatalogYear() };
    const title = fillSeoText(product.metaTitle ?? "", values) || product.name;
    const description = fillSeoText(product.metaDescription ?? "", values) || defaultMetaDescription(values);
    return {
      title,
      description,
      alternates: { canonical: productHref(product.slug) },
      openGraph: { title, description },
    };
  }
  const { category } = resolved;
  const [stats, year] = await Promise.all([getCategoryStats(category.slug), getCatalogYear()]);
  const values = { name: category.name, year, ...stats };
  const title = fillCategoryText(category.metaTitle ?? "", values) || defaultCategoryTitle(category.name);
  const description =
    fillCategoryText(category.metaDescription ?? "", values) || defaultCategoryDescription(values, category.description);
  return {
    title,
    description,
    alternates: { canonical: categoryHref(category) },
    openGraph: { title, description },
  };
}

/*
 * The URL decides the whole page (category vs product), so it is read inside
 * Suspense: client navigations reuse one prefetched shell (header, nav,
 * skeleton) and the resolved page streams in. Prerendered paths still ship
 * full HTML.
 */
export default function StorefrontPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<CategoryPageSkeleton />}>
      <Storefront params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Storefront({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const { slug } = await params;
  const resolved = await resolvePath(slug);
  if (!resolved) {
    notFound();
  }

  if (resolved.type === "product") {
    return <ProductDetail product={resolved.product} />;
  }
  return (
    <CategoryPageView
      category={resolved.category}
      trail={resolved.trail}
      searchParams={searchParams}
    />
  );
}

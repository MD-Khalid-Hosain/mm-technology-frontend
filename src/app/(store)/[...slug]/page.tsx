import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CategoryPageSkeleton, CategoryPageView } from "@/components/category/CategoryPageView";
import { ProductDetail } from "@/components/product/ProductDetail";
import { getAllStorefrontPaths, resolvePath } from "@/lib/api/catalog";
import { categoryHref, productHref } from "@/lib/catalog";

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
    return {
      title: resolved.product.name,
      alternates: { canonical: productHref(resolved.product.slug) },
    };
  }
  return {
    title: `${resolved.category.name} Price in Bangladesh`,
    description: resolved.category.description,
    alternates: { canonical: categoryHref(resolved.category) },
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

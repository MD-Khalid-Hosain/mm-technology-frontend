import type { Product } from "@/types/product";
import { ProductCard } from "@/components/ui/ProductCard";

/** "full": page-wide grid · "sidebar": grid next to the category filter sidebar. */
const columns = {
  full: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
  sidebar: "grid-cols-2 md:grid-cols-3 xl:grid-cols-4",
} as const;

export function ProductGrid({
  products,
  layout = "full",
  variant = "standard",
}: {
  products: Product[];
  layout?: keyof typeof columns;
  variant?: "standard" | "listing";
}) {
  return (
    <ul className={`grid gap-3 ${columns[layout]}`}>
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} variant={variant} />
        </li>
      ))}
    </ul>
  );
}

export function ProductGridSkeleton({
  count = 10,
  layout = "full",
}: {
  count?: number;
  layout?: keyof typeof columns;
}) {
  return (
    <ul className={`grid gap-3 ${columns[layout]}`} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="animate-pulse rounded border border-border bg-white p-3 motion-reduce:animate-none">
          <div className="h-[120px] rounded bg-background sm:h-[140px]" />
          <div className="mt-3 h-3 rounded bg-background" />
          <div className="mt-2 h-3 w-2/3 rounded bg-background" />
          <div className="mt-3 h-4 w-1/2 rounded bg-background" />
          <div className="mt-3 h-9 rounded bg-background" />
        </li>
      ))}
    </ul>
  );
}

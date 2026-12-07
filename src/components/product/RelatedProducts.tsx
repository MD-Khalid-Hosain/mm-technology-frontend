import Link from "next/link";
import { ProductImage } from "@/components/product/ProductImage";
import { getDiscount, productHref } from "@/lib/catalog";
import { formatBdt } from "@/lib/format";
import type { Product } from "@/types/product";

/** Product page side list: sticky with its own scroll on xl, a grid below the details otherwise. */
export function RelatedProducts({
  products,
  className = "",
}: {
  products: Product[];
  className?: string;
}) {
  if (products.length === 0) {
    return null;
  }

  return (
    <aside
      aria-labelledby="related-products-title"
      className={`flex flex-col rounded-md border border-border bg-white xl:sticky xl:top-[124px] xl:max-h-[calc(100vh-140px)] ${className}`}
    >
      <h2
        id="related-products-title"
        className="border-b border-border px-4 py-3 text-sm font-bold uppercase tracking-wide text-foreground"
      >
        Related Products
      </h2>
      <ul className="grid sm:grid-cols-2 xl:grid-cols-1 xl:overflow-y-auto xl:overscroll-contain">
        {products.map((product) => {
          const discount = getDiscount(product);
          return (
            <li key={product.id} className="border-b border-border last:border-b-0 sm:odd:border-r xl:odd:border-r-0">
              <Link
                href={productHref(product.slug)}
                className="flex gap-3 px-4 py-3 transition-colors hover:bg-background"
              >
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded border border-border bg-white p-1">
                  <ProductImage
                    src={product.image}
                    alt=""
                    width={64}
                    height={64}
                    className="h-full w-full object-contain"
                  />
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 text-[13px] font-medium leading-snug text-foreground">
                    {product.name}
                  </span>
                  <span className="mt-1 flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-bold text-primary">{formatBdt(product.price)}</span>
                    {discount.amount > 0 && (
                      <span className="text-xs text-muted line-through">
                        <span className="sr-only">Regular price </span>
                        {formatBdt(product.originalPrice)}
                      </span>
                    )}
                  </span>
                  {discount.amount > 0 && (
                    <span className="mt-0.5 block text-xs font-medium text-success">
                      Save: {formatBdt(discount.amount)}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

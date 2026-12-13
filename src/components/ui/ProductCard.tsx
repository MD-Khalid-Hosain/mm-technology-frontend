import type { ReactNode } from "react";
import Link from "next/link";
import { Zap } from "lucide-react";
import type { Product } from "@/types/product";
import { formatBdt } from "@/lib/format";
import { getDiscount, productHref } from "@/lib/catalog";
import { ProductImage } from "@/components/product/ProductImage";
import {
  AddToCartButton,
  CompareButton,
  WishlistButton,
} from "@/components/product/ShopButtons";
import { StockStatusLabel } from "@/components/product/StockStatusLabel";
import { QuickViewButton } from "@/components/product/QuickView";
import { toQuickViewProduct } from "@/lib/quick-view";

type ProductCardProps = {
  product: Product;
  /** flash/standard: home carousels · listing: category grid with specs + compare. */
  variant?: "flash" | "standard" | "listing";
  /** Replaces the listing card's cart/compare buttons (e.g. "Add To PC Builder"). */
  action?: ReactNode;
};

export function ProductCard({ product, variant = "standard", action }: ProductCardProps) {
  const isFlash = variant === "flash";
  const isListing = variant === "listing";
  const href = productHref(product.slug);
  const discount = getDiscount(product);

  return (
    // `relative` also contains the sr-only labels, so off-screen carousel slides cannot widen the page.
    <article className="group relative flex h-full flex-col overflow-hidden rounded border border-border bg-white shadow-sm transition-[border-color,box-shadow] hover:border-primary/35 hover:shadow-md">
      <div className="relative px-2 pt-2">
        {/* Badges: Save first, then the offer badge; they wrap instead of running under the buttons. */}
        {discount.amount > 0 || product.promoLabel ? (
          <div className="absolute left-3 right-12 top-3 z-10 flex flex-wrap items-start gap-1">
            {discount.amount > 0 && (
              <span className="rounded bg-brand-orange-strong px-1.5 py-0.5 text-[11px] font-semibold leading-tight text-white">
                Save {formatBdt(discount.amount)}
              </span>
            )}
            {product.promoLabel && (
              <span className="inline-flex min-w-0 items-center gap-0.5 rounded bg-primary px-1.5 py-0.5 text-[11px] font-semibold leading-tight text-white">
                <Zap className="h-3 w-3 shrink-0 fill-current" aria-hidden />
                <span className="min-w-0 break-words">{product.promoLabel}</span>
              </span>
            )}
          </div>
        ) : null}
        <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
          <WishlistButton productId={product.id} productName={product.name} />
          <QuickViewButton product={toQuickViewProduct(product)} />
        </div>
        {/* Duplicate of the title link for pointer users; hidden from keyboard/AT. */}
        <Link href={href} className="block" tabIndex={-1} aria-hidden>
          <div
            className={`flex items-center justify-center bg-white ${
              isListing ? "h-[140px] sm:h-[170px]" : "h-[120px] sm:h-[140px]"
            }`}
          >
            <ProductImage
              src={product.image}
              alt=""
              width={240}
              height={180}
              sizes="(min-width: 1280px) 240px, (min-width: 640px) 33vw, 50vw"
              className={`w-auto object-contain ${
                isListing ? "max-h-[124px] sm:max-h-[154px]" : "max-h-[104px] sm:max-h-[124px]"
              }`}
            />
          </div>
        </Link>
      </div>

      <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-1.5 sm:px-3 sm:pb-3">
        <h3
          className={`mb-1.5 min-h-[2.7em] leading-[1.35] ${
            isListing ? "text-[13px] font-semibold md:text-sm" : "text-xs md:text-[13px]"
          }`}
        >
          <Link href={href} className="line-clamp-2 break-words text-foreground hover:text-primary">
            {product.name}
          </Link>
        </h3>

        {isListing && product.highlights && product.highlights.length > 0 && (
          <ul
            aria-label="Key features"
            className="mb-2 list-disc space-y-1 pl-3.5 text-[11px] leading-snug text-foreground/75 marker:text-primary max-sm:[&>li:nth-child(n+4)]:hidden md:text-xs"
          >
            {product.highlights.slice(0, 4).map((line) => (
              <li key={line} className="break-words pl-0.5">
                {line}
              </li>
            ))}
          </ul>
        )}

        <div className={`mb-1 flex flex-wrap items-baseline gap-x-1.5 ${isListing ? "mt-auto" : ""}`}>
          <span className="text-[15px] font-bold text-primary md:text-base">
            {formatBdt(product.price)}
          </span>
          {discount.amount > 0 && (
            <span className="text-[11px] text-muted line-through md:text-xs">
              <span className="sr-only">Regular price </span>
              {formatBdt(product.originalPrice)}
            </span>
          )}
        </div>

        <StockStatusLabel status={product.stockStatus} className="mb-2.5 text-[11px] md:text-xs" />

        {isListing && action ? (
          action
        ) : isListing ? (
          <div className="flex gap-1.5">
            <AddToCartButton
              productId={product.id}
              productName={product.name}
              stockStatus={product.stockStatus}
              variant="compact"
            />
            <CompareButton productId={product.id} productName={product.name} />
          </div>
        ) : (
          <div className="mt-auto flex gap-1.5">
            <Link
              href={href}
              className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded text-xs font-semibold text-white transition-colors md:text-[13px] ${
                isFlash
                  ? "bg-brand-orange-strong hover:bg-brand-orange-strong/90"
                  : "bg-primary hover:bg-primary/90"
              }`}
            >
              {isFlash && <Zap className="h-3.5 w-3.5 fill-current" aria-hidden />}
              {isFlash ? "View Deal" : "View Details"}
              <span className="sr-only">: {product.name}</span>
            </Link>
            <AddToCartButton
              productId={product.id}
              productName={product.name}
              stockStatus={product.stockStatus}
            />
          </div>
        )}
      </div>
    </article>
  );
}

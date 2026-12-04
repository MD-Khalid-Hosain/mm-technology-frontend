import Image from "next/image";
import Link from "next/link";
import { Zap } from "lucide-react";
import type { Product } from "@/types/product";
import { formatBdt } from "@/lib/format";
import { FlashSaleCountdown } from "@/components/home/FlashSaleCountdown";

type ProductCardProps = {
  product: Product;
  variant?: "flash" | "standard";
};

export function ProductCard({ product, variant = "standard" }: ProductCardProps) {
  const isFlash = variant === "flash";

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded border border-border bg-white shadow-sm transition-[border-color,box-shadow] hover:border-primary/35 hover:shadow-md">
      <div className="relative px-2 pt-2">
        <span className="absolute left-3 top-3 z-10 rounded bg-brand-orange px-1.5 py-0.5 text-[10px] font-semibold text-white">
          Save: {formatBdt(product.saveAmount)}
        </span>
        <Link href={`/product/${product.slug}`} className="block">
          <div className="flex h-[110px] items-center justify-center bg-white sm:h-[130px] md:h-[140px]">
            <Image
              src={product.image}
              alt={product.name}
              width={200}
              height={140}
              className="max-h-[96px] w-auto object-contain sm:max-h-[120px]"
            />
          </div>
        </Link>
      </div>

      <div className="flex flex-1 flex-col px-2 pb-2 pt-1 sm:px-3 sm:pb-3">
        <Link
          href={`/product/${product.slug}`}
          className="mb-2 line-clamp-2 overflow-hidden break-words text-[11px] leading-[1.35] text-foreground hover:text-primary md:text-xs"
        >
          {product.name}
        </Link>

        <div className="mb-2 flex flex-wrap items-baseline gap-1.5">
          <span
            className={`text-sm font-bold md:text-[15px] ${
              isFlash ? "text-navy" : "text-primary"
            }`}
          >
            {formatBdt(product.price)}
          </span>
          <span className="text-[10px] text-muted line-through md:text-[11px]">
            {formatBdt(product.originalPrice)}
          </span>
        </div>

        {isFlash && (
          <div className="mb-2">
            <FlashSaleCountdown />
          </div>
        )}

        {isFlash ? (
          <Link
            href={`/product/${product.slug}`}
            className="mt-auto flex h-9 items-center justify-center gap-1.5 rounded bg-brand-orange text-sm font-semibold text-white hover:bg-brand-orange/90"
          >
            <Zap className="h-3.5 w-3.5 fill-current" />
            View Deal
          </Link>
        ) : (
          <Link
            href={`/product/${product.slug}`}
            className="mt-auto flex h-8 items-center justify-center rounded bg-primary text-[11px] font-semibold text-white hover:bg-primary/90 md:text-xs"
          >
            View Details
          </Link>
        )}
      </div>
    </article>
  );
}
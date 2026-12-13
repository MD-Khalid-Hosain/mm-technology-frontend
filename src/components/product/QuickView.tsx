"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowRight, Eye, X, Zap } from "lucide-react";
import type { QuickViewProduct } from "@/lib/quick-view";
import { formatBdt } from "@/lib/format";
import { getDiscount, productHref } from "@/lib/catalog";
import { ProductImage } from "@/components/product/ProductImage";
import { AddToCartButton, CompareButton, WishlistButton } from "@/components/product/ShopButtons";
import { StockStatusLabel } from "@/components/product/StockStatusLabel";

/** Eye button on product cards; opens the product's key details in a dialog. */
export function QuickViewButton({ product, className = "" }: { product: QuickViewProduct; className?: string }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Quick overview: ${product.name}`}
        aria-haspopup="dialog"
        title="Quick overview"
        className={`flex h-8 w-8 items-center justify-center rounded-full border border-border bg-white text-muted transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${className}`}
      >
        <Eye className="h-4 w-4" strokeWidth={2} aria-hidden />
      </button>
      {open ? (
        <QuickViewDialog
          product={product}
          onClose={() => {
            setOpen(false);
            buttonRef.current?.focus();
          }}
        />
      ) : null}
    </>
  );
}

function QuickViewDialog({ product, onClose }: { product: QuickViewProduct; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const images = [product.image, ...(product.gallery ?? [])].slice(0, 5);
  const [active, setActive] = useState(0);
  const discount = getDiscount(product);
  const href = productHref(product.slug);
  const details = [
    product.code ? ["Product ID", product.code] : null,
    product.model ? ["Model", product.model] : null,
    product.warranty ? ["Warranty", product.warranty] : null,
  ].filter((row): row is [string, string] => row !== null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  // Rendered into <body>: a carousel slide that scrolls away can't hide or disable it.
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) ref.current?.close();
      }}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-3xl overflow-hidden rounded-lg bg-white p-0 text-foreground shadow-2xl backdrop:bg-black/55"
    >
      <div className="relative max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain">
        <button
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Close quick overview"
          className="absolute right-2.5 top-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-muted transition-colors hover:bg-background hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
        >
          <X className="h-5 w-5" strokeWidth={2} aria-hidden />
        </button>

        <div className="grid gap-5 p-4 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] sm:p-6">
          {/* Images */}
          <div>
            <div className="flex h-56 items-center justify-center rounded-md border border-border bg-white p-3 sm:h-72">
              <ProductImage
                key={images[active]}
                src={images[active]}
                alt={product.name}
                width={360}
                height={300}
                sizes="(min-width: 640px) 320px, 90vw"
                className="max-h-full w-auto object-contain"
              />
            </div>
            {images.length > 1 ? (
              <ul className="mt-2.5 flex flex-wrap gap-2" aria-label="Product images">
                {images.map((src, index) => (
                  <li key={src + index}>
                    <button
                      type="button"
                      onClick={() => setActive(index)}
                      aria-label={`Show image ${index + 1} of ${images.length}`}
                      aria-current={index === active}
                      className={`flex h-14 w-14 items-center justify-center rounded border bg-white p-1 ${
                        index === active ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/50"
                      }`}
                    >
                      <ProductImage src={src} alt="" width={56} height={56} className="max-h-full w-auto object-contain" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {/* Details */}
          <div className="min-w-0">
            <p className="pr-10 text-xs font-semibold uppercase tracking-wide text-primary">{product.brand}</p>
            <h2 id={titleId} className="mt-1 pr-8 text-base font-semibold leading-snug text-foreground sm:text-lg">
              {product.name}
            </h2>

            {discount.amount > 0 || product.promoLabel ? (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {discount.amount > 0 ? (
                  <span className="rounded bg-brand-orange-strong px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    Save {formatBdt(discount.amount)}
                  </span>
                ) : null}
                {product.promoLabel ? (
                  <span className="inline-flex items-center gap-1 rounded bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    <Zap className="h-3 w-3 shrink-0 fill-current" aria-hidden />
                    {product.promoLabel}
                  </span>
                ) : null}
              </div>
            ) : null}

            <div className="mt-3 flex flex-wrap items-baseline gap-x-2">
              <span className="text-xl font-bold text-primary sm:text-2xl">{formatBdt(product.price)}</span>
              {discount.amount > 0 ? (
                <span className="text-sm text-muted line-through">
                  <span className="sr-only">Regular price </span>
                  {formatBdt(product.originalPrice)}
                </span>
              ) : null}
            </div>
            <StockStatusLabel status={product.stockStatus} className="mt-1 text-sm" />

            {product.highlights && product.highlights.length > 0 ? (
              <>
                <h3 className="mt-4 text-sm font-semibold text-foreground">Key features</h3>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-sm leading-snug text-foreground/80 marker:text-primary">
                  {product.highlights.map((line) => (
                    <li key={line} className="break-words">
                      {line}
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            {details.length > 0 ? (
              <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[13px]">
                {details.map(([label, value]) => (
                  <div key={label} className="contents">
                    <dt className="text-muted">{label}</dt>
                    <dd className="break-words font-medium text-foreground">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            <div className="mt-5 grid grid-cols-2 gap-2 [&>div>button]:w-full">
              <div className="col-span-2 flex">
                <AddToCartButton
                  productId={product.id}
                  productName={product.name}
                  stockStatus={product.stockStatus}
                  variant="full"
                />
              </div>
              <div>
                <WishlistButton productId={product.id} productName={product.name} labelled />
              </div>
              <div>
                <CompareButton productId={product.id} productName={product.name} size="page" />
              </div>
            </div>

            <Link
              href={href}
              onClick={() => ref.current?.close()}
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
            >
              View full details
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}

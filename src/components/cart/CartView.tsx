"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, Loader2, Lock, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { CartTotals } from "@/components/cart/CartTotals";
import { PromoCodeForm, RewardPointsForm } from "@/components/cart/DiscountForms";
import { ProductImage } from "@/components/product/ProductImage";
import { StockStatusLabel } from "@/components/product/StockStatusLabel";
import { productHref } from "@/lib/catalog";
import { formatBdt } from "@/lib/format";
import { shopActions, useShop } from "@/lib/shop-store";
import { useCartQuote } from "@/lib/use-cart-quote";
import type { CartLine } from "@/types/cart";

const noop = () => () => {};
/** False on the server and during hydration: the cart lives in localStorage. */
export function useIsClient() {
  return useSyncExternalStore(noop, () => true, () => false);
}

/** Shopping cart page body. */
export function CartView() {
  const isClient = useIsClient();
  const { cartCount } = useShop();
  const { quote, loading, error, retry } = useCartQuote();

  if (!isClient || (cartCount > 0 && !quote && !error)) {
    return <CartSkeleton />;
  }

  if (cartCount === 0) {
    return (
      <div className="flex flex-col items-center rounded-lg border border-border bg-white px-6 py-14 text-center shadow-sm">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-background text-muted">
          <ShoppingBag className="h-8 w-8" strokeWidth={1.5} aria-hidden />
        </span>
        <h2 className="mt-4 text-lg font-semibold">Your cart is empty</h2>
        <p className="mt-1 max-w-sm text-sm text-muted">Browse our products and add the ones you like to your cart.</p>
        <Link
          href="/"
          className="mt-5 flex h-11 items-center gap-2 rounded-md bg-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-navy"
        >
          Start Shopping
        </Link>
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="rounded-lg border border-border bg-white px-6 py-12 text-center text-sm shadow-sm" role="alert">
        <p className="text-danger">We couldn&apos;t load your cart.</p>
        <button
          type="button"
          onClick={retry}
          className="mt-3 rounded-md border border-primary px-4 py-2 font-semibold text-primary hover:bg-primary hover:text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  const clearAll = () => {
    if (window.confirm("Remove all products from your cart?")) {
      shopActions.clearCart();
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <section className="overflow-hidden rounded-lg border border-border bg-white shadow-sm" aria-labelledby="cart-items-title">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <h2 id="cart-items-title" className="text-base font-semibold">
            Cart Items <span className="font-normal text-muted">({cartCount} {cartCount === 1 ? "item" : "items"})</span>
          </h2>
          <button
            type="button"
            onClick={clearAll}
            className="flex items-center gap-1.5 rounded px-2 py-1 text-sm font-medium text-danger transition-colors hover:bg-danger/5"
          >
            <Trash2 className="h-4 w-4" strokeWidth={2.25} aria-hidden />
            Clear All
          </button>
        </div>

        {quote.hasUnavailable && (
          <p className="flex items-start gap-2 border-b border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger sm:px-5" role="alert">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
            Some products are no longer available. Remove them to continue to checkout.
          </p>
        )}

        <ul className={`divide-y divide-border transition-opacity ${loading ? "opacity-70" : ""}`} aria-busy={loading}>
          {quote.lines.map((line) => (
            <CartRow key={line.productId} line={line} />
          ))}
        </ul>

        <div className="border-t border-border px-4 py-3.5 sm:px-5">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
            <ArrowLeft className="h-4 w-4" strokeWidth={2.25} aria-hidden />
            Continue Shopping
          </Link>
        </div>
      </section>

      <aside
        className="space-y-4 rounded-lg border border-border bg-white p-4 shadow-sm sm:p-5 lg:sticky lg:top-[96px] xl:top-[140px]"
        aria-labelledby="cart-summary-title"
      >
        <h2 id="cart-summary-title" className="text-base font-semibold">
          Order Summary
        </h2>
        <PromoCodeForm quote={quote} loading={loading} />
        <RewardPointsForm quote={quote} loading={loading} loginNext="/cart" />
        <div className="border-t border-border pt-4">
          <CartTotals quote={quote} />
        </div>
        {quote.hasUnavailable ? (
          <span
            aria-disabled
            className="flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-md bg-border text-sm font-bold text-muted"
          >
            Proceed to Checkout
          </span>
        ) : (
          <Link
            href="/checkout"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-bold text-white transition-colors hover:bg-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Lock className="h-4 w-4" strokeWidth={2.5} aria-hidden />}
            Proceed to Checkout
          </Link>
        )}
      </aside>
    </div>
  );
}

function CartRow({ line }: { line: CartLine }) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = (value: string) => {
    setDraft(null);
    const quantity = Number(value);
    if (Number.isFinite(quantity) && quantity >= 1) {
      shopActions.setQuantity(line.productId, quantity);
    }
  };
  const stepButton =
    "flex h-9 w-9 items-center justify-center text-foreground transition-colors hover:bg-background hover:text-primary disabled:cursor-not-allowed disabled:text-muted/50 disabled:hover:bg-transparent";

  return (
    <li className="flex gap-3 px-4 py-4 sm:gap-4 sm:px-5">
      <Link
        href={productHref(line.slug)}
        tabIndex={-1}
        aria-hidden
        className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-white p-1.5"
      >
        <ProductImage src={line.image} alt="" width={80} height={80} sizes="80px" className="max-h-full w-auto object-contain" />
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <Link href={productHref(line.slug)} className="line-clamp-2 text-sm font-semibold leading-snug hover:text-primary">
              {line.name}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px]">
              <span className="font-semibold text-primary">{formatBdt(line.price)}</span>
              {line.originalPrice > line.price && <s className="text-xs text-muted">{formatBdt(line.originalPrice)}</s>}
              {line.available ? (
                line.stockStatus !== "in_stock" && <StockStatusLabel status={line.stockStatus} className="text-xs" />
              ) : (
                <span className="rounded bg-danger/10 px-1.5 py-px text-xs font-semibold text-danger">Unavailable</span>
              )}
            </div>
          </div>
          <p className="shrink-0 text-base font-bold text-foreground sm:text-right">
            <span className="sr-only">Line total: </span>
            {formatBdt(line.lineTotal)}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex h-9 items-center overflow-hidden rounded-md border border-border" role="group" aria-label={`Quantity for ${line.name}`}>
            <button
              type="button"
              className={stepButton}
              onClick={() => shopActions.setQuantity(line.productId, line.quantity - 1)}
              disabled={line.quantity <= 1}
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" strokeWidth={2.25} aria-hidden />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={line.maxQuantity}
              value={draft ?? line.quantity}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={(event) => commit(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  commit(event.currentTarget.value);
                }
              }}
              aria-label="Quantity"
              className="h-full w-12 border-x border-border text-center text-sm font-semibold outline-none [appearance:textfield] focus:bg-primary/5 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <button
              type="button"
              className={stepButton}
              onClick={() => shopActions.setQuantity(line.productId, line.quantity + 1)}
              disabled={line.quantity >= line.maxQuantity || !line.available}
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" strokeWidth={2.25} aria-hidden />
            </button>
          </div>
          <button
            type="button"
            onClick={() => shopActions.removeFromCart(line.productId)}
            className="flex items-center gap-1.5 rounded px-2 py-1 text-[13px] font-medium text-danger transition-colors hover:bg-danger/5"
          >
            <Trash2 className="h-4 w-4" strokeWidth={2.25} aria-hidden />
            Remove
            <span className="sr-only">{line.name}</span>
          </button>
        </div>
      </div>
    </li>
  );
}

function CartSkeleton() {
  const bar = "animate-pulse rounded bg-background motion-reduce:animate-none";
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]" aria-hidden>
      <div className="rounded-lg border border-border bg-white shadow-sm">
        <div className="border-b border-border px-5 py-4">
          <div className={`h-5 w-40 ${bar}`} />
        </div>
        {[0, 1].map((key) => (
          <div key={key} className="flex gap-4 border-b border-border px-5 py-4 last:border-0">
            <div className={`h-20 w-20 shrink-0 ${bar}`} />
            <div className="flex-1 space-y-2.5">
              <div className={`h-4 w-3/4 ${bar}`} />
              <div className={`h-4 w-1/3 ${bar}`} />
              <div className={`h-9 w-32 ${bar}`} />
            </div>
          </div>
        ))}
      </div>
      <div className="space-y-4 rounded-lg border border-border bg-white p-5 shadow-sm">
        <div className={`h-5 w-36 ${bar}`} />
        <div className={`h-10 ${bar}`} />
        <div className={`h-10 ${bar}`} />
        <div className={`h-32 ${bar}`} />
        <div className={`h-12 ${bar}`} />
      </div>
    </div>
  );
}

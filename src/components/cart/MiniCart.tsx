"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, ShoppingBag, ShoppingCart, X } from "lucide-react";
import { CartTotals } from "@/components/cart/CartTotals";
import { ProductImage } from "@/components/product/ProductImage";
import { ShopCountBadge } from "@/components/product/ShopButtons";
import { productHref } from "@/lib/catalog";
import { formatBdt } from "@/lib/format";
import { shopActions, useShop } from "@/lib/shop-store";
import { useCartQuote } from "@/lib/use-cart-quote";

const OPEN_DELAY = 120;
const CLOSE_DELAY = 220;

/**
 * Header cart icon (desktop). Hover or keyboard focus shows the mini cart;
 * clicking the icon opens the cart page (touch devices go straight there).
 */
export function MiniCart({ linkClassName }: { linkClassName: string }) {
  const [open, setOpen] = useState(false);
  const [wanted, setWanted] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const rootRef = useRef<HTMLLIElement>(null);
  const panelId = useId();

  const schedule = (next: boolean, delay: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(next), delay);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        rootRef.current?.querySelector<HTMLElement>("a")?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <li
      ref={rootRef}
      className="relative border-l border-border"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          setWanted(true);
          schedule(true, OPEN_DELAY);
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") {
          schedule(false, CLOSE_DELAY);
        }
      }}
      onFocus={() => {
        setWanted(true);
        schedule(true, 0);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          schedule(false, 0);
        }
      }}
    >
      <Link href="/cart" className={linkClassName} aria-label="Cart">
        <ShoppingCart className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden />
        <ShopCountBadge kind="cart" className="right-1.5 top-1" />
      </Link>

      {/* pt-2 bridges the gap so the pointer can travel from the icon into the panel. */}
      <div
        className={`absolute right-0 top-full z-[60] pt-2 transition-[opacity,transform,visibility] duration-200 ease-out motion-reduce:transition-none ${
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0"
        }`}
      >
        <div id={panelId} role="region" aria-label="Cart summary" className="w-[360px] rounded-lg border border-border bg-white text-foreground shadow-xl">
          {wanted && <MiniCartBody onNavigate={() => setOpen(false)} />}
        </div>
      </div>
    </li>
  );
}

function MiniCartBody({ onNavigate }: { onNavigate: () => void }) {
  const { cartCount } = useShop();
  const { quote, loading, error, retry } = useCartQuote();

  if (cartCount === 0) {
    return (
      <div className="flex flex-col items-center px-6 py-8 text-center">
        <ShoppingBag className="h-10 w-10 text-muted" strokeWidth={1.5} aria-hidden />
        <p className="mt-3 font-semibold">Your cart is empty</p>
        <p className="mt-1 text-sm text-muted">Find something you like and add it here.</p>
      </div>
    );
  }

  if (!quote) {
    return (
      <p className="flex items-center justify-center gap-2 px-6 py-10 text-sm text-muted" role="status">
        {error ? (
          <>
            We couldn&apos;t load your cart.
            <button type="button" onClick={retry} className="font-semibold text-primary hover:underline">
              Retry
            </button>
          </>
        ) : (
          <>
            <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />
            Loading your cart…
          </>
        )}
      </p>
    );
  }

  return (
    <div className={loading ? "opacity-70 transition-opacity" : "transition-opacity"} aria-busy={loading}>
      <ul className="max-h-[288px] divide-y divide-border overflow-y-auto overscroll-contain">
        {quote.lines.map((line) => (
          <li key={line.productId} className="flex gap-3 p-3.5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded border border-border bg-white p-1">
              <ProductImage src={line.image} alt="" width={56} height={56} sizes="56px" className="max-h-full w-auto object-contain" />
            </span>
            <div className="min-w-0 flex-1">
              <Link
                href={productHref(line.slug)}
                onClick={onNavigate}
                className="line-clamp-2 text-[13px] font-semibold leading-snug hover:text-primary"
              >
                {line.name}
              </Link>
              <p className="mt-1 text-xs text-muted">
                {line.quantity} × {formatBdt(line.price)}
                {!line.available && <span className="ml-1.5 font-semibold text-danger">· Unavailable</span>}
              </p>
            </div>
            <button
              type="button"
              onClick={() => shopActions.removeFromCart(line.productId)}
              aria-label={`Remove ${line.name} from cart`}
              className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded text-muted transition-colors hover:bg-danger/5 hover:text-danger"
            >
              <X className="h-4 w-4" strokeWidth={2.25} aria-hidden />
            </button>
          </li>
        ))}
      </ul>

      <div className="border-t border-border px-3.5 py-3">
        <CartTotals quote={quote} shippingPending="Calculated later" compact />
      </div>

      <div className="grid grid-cols-2 gap-2.5 border-t border-border p-3.5">
        <Link
          href="/cart"
          onClick={onNavigate}
          className="flex h-10 items-center justify-center rounded-md border border-border text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
        >
          View Cart
        </Link>
        <Link
          href="/checkout"
          onClick={onNavigate}
          className="flex h-10 items-center justify-center rounded-md bg-navy text-sm font-semibold text-white transition-colors hover:bg-primary"
        >
          Checkout
        </Link>
      </div>
    </div>
  );
}

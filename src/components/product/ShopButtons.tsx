"use client";

import { useRef, useState } from "react";
import { Check, GitCompare, Heart, ShoppingCart } from "lucide-react";
import { COMPARE_LIMIT, shopActions, useShop } from "@/lib/shop-store";
import type { StockStatus } from "@/types/product";

type AddToCartButtonProps = {
  productId: string;
  productName: string;
  stockStatus: StockStatus;
  /**
   * "icon": square icon button (home cards) · "compact": labelled button on
   * listing cards · "full": large labelled button on the product page.
   */
  variant?: "icon" | "compact" | "full";
  /** Units added per click (product page quantity stepper). */
  quantity?: number;
};

function cartLabel(stockStatus: StockStatus) {
  if (stockStatus === "out_of_stock") return "Out of Stock";
  if (stockStatus === "upcoming") return "Coming Soon";
  if (stockStatus === "pre_order") return "Pre-Order";
  return "Add to Cart";
}

export function AddToCartButton({
  productId,
  productName,
  stockStatus,
  variant = "icon",
  quantity = 1,
}: AddToCartButtonProps) {
  const [added, setAdded] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const unavailable = stockStatus === "out_of_stock" || stockStatus === "upcoming";
  const label = cartLabel(stockStatus);

  const handleClick = () => {
    shopActions.addToCart(productId, quantity);
    setAdded(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAdded(false), 1600);
  };

  const Icon = added ? Check : ShoppingCart;
  const announcement = (
    <span className="sr-only" aria-live="polite">
      {added ? `${quantity > 1 ? `${quantity} × ` : ""}${productName} added to cart` : ""}
    </span>
  );

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={unavailable}
        aria-label={unavailable ? `${productName}: ${label}` : `Add ${productName} to cart`}
        title={label}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-primary/40 text-primary transition-colors hover:bg-primary hover:text-white disabled:cursor-not-allowed disabled:border-border disabled:text-muted disabled:hover:bg-transparent"
      >
        <Icon className="h-4 w-4" strokeWidth={2} aria-hidden />
        {announcement}
      </button>
    );
  }

  const size =
    variant === "full" ? "h-11 flex-1 gap-2 px-5 text-sm" : "h-9 min-w-0 flex-1 gap-1.5 px-2 text-xs";

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={unavailable}
      className={`flex items-center justify-center whitespace-nowrap rounded bg-primary font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-border disabled:text-muted ${size}`}
    >
      <Icon className={variant === "full" ? "h-4 w-4" : "h-3.5 w-3.5"} aria-hidden />
      {added ? "Added" : label}
      {variant === "compact" && !unavailable && <span className="sr-only">: {productName}</span>}
      {announcement}
    </button>
  );
}

export function CompareButton({
  productId,
  productName,
  size = "card",
}: {
  productId: string;
  productName: string;
  /** card: icon-only below sm on listing cards · page: labelled 44px button. */
  size?: "card" | "page";
}) {
  const { isCompared } = useShop();
  const [full, setFull] = useState(false);
  const active = isCompared(productId);

  return (
    <button
      type="button"
      onClick={() => setFull(!shopActions.toggleCompare(productId))}
      aria-pressed={active}
      title={active ? "Remove from compare" : "Add to compare"}
      className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded border font-medium transition-colors ${
        size === "page"
          ? "h-11 px-4 text-sm"
          : "h-9 w-9 flex-none text-xs sm:w-auto sm:flex-1 sm:px-2"
      } ${
        active
          ? "border-primary bg-primary/5 text-primary"
          : "border-border text-muted hover:border-primary/50 hover:text-primary"
      }`}
    >
      <GitCompare className="h-3.5 w-3.5" aria-hidden />
      <span className={size === "card" ? "max-sm:sr-only" : ""}>{active ? "Added" : "Compare"}</span>
      <span className="sr-only">: {productName}</span>
      <span className="sr-only" aria-live="polite">
        {full ? `You can compare up to ${COMPARE_LIMIT} products` : ""}
      </span>
    </button>
  );
}

type WishlistButtonProps = {
  productId: string;
  productName: string;
  className?: string;
  /** Labelled 44px button for the product page. */
  labelled?: boolean;
};

export function WishlistButton({
  productId,
  productName,
  className = "",
  labelled = false,
}: WishlistButtonProps) {
  const { isWishlisted } = useShop();
  const active = isWishlisted(productId);

  if (labelled) {
    return (
      <button
        type="button"
        onClick={() => shopActions.toggleWishlist(productId)}
        aria-pressed={active}
        className={`flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded border px-4 text-sm font-medium transition-colors ${
          active
            ? "border-brand-orange-strong/50 bg-brand-orange-strong/5 text-brand-orange-strong"
            : "border-border text-muted hover:border-brand-orange-strong/50 hover:text-brand-orange-strong"
        } ${className}`}
      >
        <Heart className="h-4 w-4" strokeWidth={2} fill={active ? "currentColor" : "none"} aria-hidden />
        {active ? "Wishlisted" : "Wishlist"}
        <span className="sr-only">: {productName}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => shopActions.toggleWishlist(productId)}
      aria-pressed={active}
      aria-label={`${active ? "Remove" : "Add"} ${productName} ${active ? "from" : "to"} wishlist`}
      className={`flex h-8 w-8 items-center justify-center rounded-full border border-border bg-white transition-colors hover:border-brand-orange-strong/50 hover:text-brand-orange-strong ${
        active ? "text-brand-orange-strong" : "text-muted"
      } ${className}`}
    >
      <Heart className="h-4 w-4" strokeWidth={2} fill={active ? "currentColor" : "none"} aria-hidden />
    </button>
  );
}

const badgeText = {
  cart: "items in cart",
  wishlist: "items in wishlist",
  compare: "products to compare",
} as const;

/** Count badge for header icons; hidden while zero. */
export function ShopCountBadge({
  kind,
  className = "",
}: {
  kind: keyof typeof badgeText;
  className?: string;
}) {
  const { cartCount, wishlistCount, compareCount } = useShop();
  const count = { cart: cartCount, wishlist: wishlistCount, compare: compareCount }[kind];

  if (count === 0) {
    return null;
  }

  return (
    <span
      className={`absolute flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-orange-strong px-1 text-[10px] font-bold leading-none text-white ${className}`}
    >
      {count > 99 ? "99+" : count}
      <span className="sr-only"> {badgeText[kind]}</span>
    </span>
  );
}

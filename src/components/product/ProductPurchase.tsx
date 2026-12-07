"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { AddToCartButton, CompareButton, WishlistButton } from "@/components/product/ShopButtons";
import type { StockStatus } from "@/types/product";

const MAX_QUANTITY = 10;

/** Quantity stepper + Add to Cart, Wishlist and Compare on the product page. */
export function ProductPurchase({
  productId,
  productName,
  stockStatus,
}: {
  productId: string;
  productName: string;
  stockStatus: StockStatus;
}) {
  const [quantity, setQuantity] = useState(1);
  const unavailable = stockStatus === "out_of_stock" || stockStatus === "upcoming";
  const clamp = (value: number) => Math.min(MAX_QUANTITY, Math.max(1, value));
  const stepButton =
    "flex h-full w-10 items-center justify-center text-muted transition-colors hover:bg-background hover:text-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent";

  return (
    <div className="flex flex-wrap gap-2">
      <div
        role="group"
        aria-label="Quantity"
        className="flex h-11 items-stretch overflow-hidden rounded border border-border bg-white"
      >
        <button
          type="button"
          onClick={() => setQuantity((value) => clamp(value - 1))}
          disabled={unavailable || quantity <= 1}
          aria-label="Decrease quantity"
          className={`${stepButton} border-r border-border`}
        >
          <Minus className="h-4 w-4" aria-hidden />
        </button>
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_QUANTITY}
          value={quantity}
          disabled={unavailable}
          onChange={(event) => setQuantity(clamp(Number.parseInt(event.target.value, 10) || 1))}
          aria-label="Quantity"
          className="w-12 border-0 text-center text-sm font-semibold text-foreground [appearance:textfield] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary disabled:bg-transparent disabled:text-muted [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
        <button
          type="button"
          onClick={() => setQuantity((value) => clamp(value + 1))}
          disabled={unavailable || quantity >= MAX_QUANTITY}
          aria-label="Increase quantity"
          className={`${stepButton} border-l border-border`}
        >
          <Plus className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="flex min-w-[150px] flex-1">
        <AddToCartButton
          productId={productId}
          productName={productName}
          stockStatus={stockStatus}
          variant="full"
          quantity={quantity}
        />
      </div>

      <div className="flex w-full gap-2 sm:w-auto">
        <WishlistButton
          productId={productId}
          productName={productName}
          labelled
          className="flex-1 sm:flex-none"
        />
        <div className="flex flex-1 sm:flex-none [&>button]:w-full">
          <CompareButton productId={productId} productName={productName} size="page" />
        </div>
      </div>
    </div>
  );
}

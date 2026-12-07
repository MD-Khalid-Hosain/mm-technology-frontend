"use client";

import { useRouter } from "next/navigation";
import { Check, Plus } from "lucide-react";
import { buildActions, useBuild } from "@/lib/pc-build-store";
import type { BuilderComponentKey, BuilderProduct } from "@/types/pc-builder";

/** "+ Add To PC Builder": puts the product in its slot and returns to the builder. */
export function AddToBuildButton({
  component,
  product,
}: {
  component: BuilderComponentKey;
  product: BuilderProduct;
}) {
  const router = useRouter();
  const selected = useBuild()[component]?.id === product.id;
  const soldOut = product.stockStatus === "out_of_stock";

  const base =
    "flex h-9 w-full items-center justify-center gap-1.5 rounded text-xs font-semibold transition-colors md:text-[13px]";

  if (selected) {
    return (
      <button
        type="button"
        onClick={() => router.push(`/pc-builder#slot-${component}`)}
        className={`${base} border border-success/30 bg-success/10 text-success hover:bg-success/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success`}
      >
        <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden />
        In Your Build
        <span className="sr-only">: {product.name}. Back to the PC Builder</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      disabled={soldOut}
      onClick={() => {
        buildActions.select(component, product);
        router.push(`/pc-builder#slot-${component}`);
      }}
      className={`${base} bg-primary text-white hover:bg-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-background disabled:text-muted`}
    >
      {soldOut ? (
        "Out of Stock"
      ) : (
        <>
          <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden />
          Add To PC Builder
        </>
      )}
      <span className="sr-only">: {product.name}</span>
    </button>
  );
}

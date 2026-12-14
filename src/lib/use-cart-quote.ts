"use client";

import { useEffect, useMemo, useState } from "react";
import { shopActions, useCart } from "@/lib/shop-store";
import type { CartItemInput, CartQuote } from "@/types/cart";

/** Quotes shared by the mini cart, cart page and checkout; refreshed when older than this. */
const FRESH_MS = 15_000;
const cache = new Map<string, { quote: CartQuote; at: number }>();

export const EMPTY_QUOTE: CartQuote = {
  lines: [],
  itemCount: 0,
  subtotal: 0,
  savings: 0,
  promo: null,
  reward: null,
  availablePoints: null,
  shipping: null,
  total: 0,
  hasUnavailable: false,
};

/**
 * Server-priced cart for the browser's cart contents (POST /api/cart/quote).
 * While a new quote loads the previous one stays on screen (`loading` is true).
 */
export function useCartQuote({ enabled = true, shippingMethod = null }: { enabled?: boolean; shippingMethod?: string | null } = {}) {
  const { items, promoCode, rewardPoints } = useCart();
  const body = useMemo(
    () => JSON.stringify({ items, promoCode, rewardPoints, shippingMethod }),
    [items, promoCode, rewardPoints, shippingMethod],
  );
  const [last, setLast] = useState<{ body: string; quote: CartQuote } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const empty = items.length === 0;

  useEffect(() => {
    if (!enabled || empty) {
      return;
    }
    const cached = cache.get(body);
    if (cached && Date.now() - cached.at < FRESH_MS) {
      return;
    }
    const controller = new AbortController();
    // Short debounce: quantity steppers can fire several changes in a row.
    const timer = window.setTimeout(() => {
      fetch("/api/cart/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: controller.signal,
      })
        .then((response) => {
          if (!response.ok) {
            throw new Error(`Status ${response.status}`);
          }
          return response.json() as Promise<CartQuote>;
        })
        .then((quote) => {
          // Keep the browser's cart in step with what the server will sell:
          // - products it no longer has (deleted, or ids from an older catalogue) come back without a
          //   line: take them out so the cart doesn't stay blocked;
          // - a quantity above the stock comes back lowered: store that, so checkout sends it.
          const lines = new Map(quote.lines.map((line) => [line.productId, line]));
          const sent = (JSON.parse(body) as { items: CartItemInput[] }).items;
          for (const item of sent) {
            const line = lines.get(item.productId);
            if (!line) shopActions.removeFromCart(item.productId);
            else if (line.quantity < item.quantity) shopActions.setQuantity(item.productId, line.quantity);
          }
          cache.set(body, { quote, at: Date.now() });
          setFailed(null);
          setLast({ body, quote });
        })
        .catch((error: Error) => {
          if (error.name !== "AbortError") {
            setFailed(body);
          }
        });
    }, 120);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [body, enabled, empty, attempt]);

  if (empty) {
    return { quote: EMPTY_QUOTE, loading: false, error: false, retry: () => {} };
  }
  const current = cache.get(body)?.quote ?? (last?.body === body ? last.quote : null);
  return {
    /** Latest quote for these contents, or the previous one while it loads (null before the first). */
    quote: current ?? last?.quote ?? null,
    loading: !current && failed !== body,
    error: failed === body,
    retry: () => {
      setFailed(null);
      setAttempt((value) => value + 1);
    },
  };
}

/** Drop cached quotes (e.g. after login/logout or placing an order). */
export function clearQuoteCache() {
  cache.clear();
}

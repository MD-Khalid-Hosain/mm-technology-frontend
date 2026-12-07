"use client";

import { useSyncExternalStore } from "react";
import { CART_MAX_QUANTITY } from "@/lib/site";
import type { CartItemInput } from "@/types/cart";

/*
 * Client-side cart & wishlist state, persisted in localStorage.
 * When the Laravel cart API is available, keep this hook's interface and
 * sync these actions with the API.
 */

type ShopState = {
  /** productId → quantity */
  cart: Record<string, number>;
  wishlist: string[];
  /** Product ids selected for comparison (max COMPARE_LIMIT). */
  compare: string[];
  /** Promo code the customer applied (validated by the server on every quote). */
  promoCode: string | null;
  /** Reward points the customer chose to redeem. */
  rewardPoints: number;
};

export const COMPARE_LIMIT = 4;

const STORAGE_KEY = "mm-shop";
const EMPTY_STATE: ShopState = { cart: {}, wishlist: [], compare: [], promoCode: null, rewardPoints: 0 };

let state: ShopState = EMPTY_STATE;
let hydrated = false;
const listeners = new Set<() => void>();

function readStorage() {
  if (hydrated || typeof window === "undefined") {
    return;
  }
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ShopState>;
      state = {
        cart: parsed.cart && typeof parsed.cart === "object" ? parsed.cart : {},
        wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
        compare: Array.isArray(parsed.compare) ? parsed.compare.slice(0, COMPARE_LIMIT) : [],
        promoCode: typeof parsed.promoCode === "string" ? parsed.promoCode : null,
        rewardPoints: Number.isInteger(parsed.rewardPoints) && parsed.rewardPoints! > 0 ? parsed.rewardPoints! : 0,
      };
    } else {
      state = EMPTY_STATE;
    }
  } catch {
    state = EMPTY_STATE;
  }
}

function setState(next: ShopState) {
  state = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: keep in-memory state.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  readStorage();
  listeners.add(listener);
  // Keep open tabs in step (add to cart in one tab, check out in another).
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      hydrated = false;
      readStorage();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot() {
  readStorage();
  return state;
}

function getServerSnapshot() {
  return EMPTY_STATE;
}

export const shopActions = {
  addToCart(productId: string, quantity = 1) {
    readStorage();
    const current = state.cart[productId] ?? 0;
    setState({ ...state, cart: { ...state.cart, [productId]: Math.min(CART_MAX_QUANTITY, current + quantity) } });
  },
  setQuantity(productId: string, quantity: number) {
    readStorage();
    if (!(productId in state.cart)) {
      return;
    }
    const next = Math.max(1, Math.min(CART_MAX_QUANTITY, Math.floor(quantity) || 1));
    setState({ ...state, cart: { ...state.cart, [productId]: next } });
  },
  removeFromCart(productId: string) {
    readStorage();
    const cart = { ...state.cart };
    delete cart[productId];
    setState({ ...state, cart });
  },
  /** Empties the cart (and forgets the promo code and points) — "Clear All" and after an order. */
  clearCart() {
    readStorage();
    setState({ ...state, cart: {}, promoCode: null, rewardPoints: 0 });
  },
  setPromoCode(code: string | null) {
    readStorage();
    setState({ ...state, promoCode: code?.trim().toUpperCase() || null });
  },
  setRewardPoints(points: number) {
    readStorage();
    setState({ ...state, rewardPoints: Math.max(0, Math.floor(points) || 0) });
  },
  toggleWishlist(productId: string) {
    readStorage();
    const wishlist = state.wishlist.includes(productId)
      ? state.wishlist.filter((id) => id !== productId)
      : [...state.wishlist, productId];
    setState({ ...state, wishlist });
  },
  /** Returns false when the compare list is already full. */
  toggleCompare(productId: string): boolean {
    readStorage();
    if (state.compare.includes(productId)) {
      setState({ ...state, compare: state.compare.filter((id) => id !== productId) });
      return true;
    }
    if (state.compare.length >= COMPARE_LIMIT) {
      return false;
    }
    setState({ ...state, compare: [...state.compare, productId] });
    return true;
  },
};

export function useShop() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const cartCount = Object.values(snapshot.cart).reduce((sum, qty) => sum + qty, 0);
  return {
    cartCount,
    wishlistCount: snapshot.wishlist.length,
    compareCount: snapshot.compare.length,
    isWishlisted: (productId: string) => snapshot.wishlist.includes(productId),
    isCompared: (productId: string) => snapshot.compare.includes(productId),
  };
}

/** Cart contents in a stable order (as added) plus the applied promo code and points. */
export function useCart(): { items: CartItemInput[]; promoCode: string | null; rewardPoints: number } {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return {
    items: cartItemsOf(snapshot.cart),
    promoCode: snapshot.promoCode,
    rewardPoints: snapshot.rewardPoints,
  };
}

const itemsCache = new WeakMap<Record<string, number>, CartItemInput[]>();

/** Same array for the same cart object, so effects keyed on it don't re-run. */
function cartItemsOf(cart: Record<string, number>) {
  let items = itemsCache.get(cart);
  if (!items) {
    items = Object.entries(cart).map(([productId, quantity]) => ({ productId, quantity }));
    itemsCache.set(cart, items);
  }
  return items;
}

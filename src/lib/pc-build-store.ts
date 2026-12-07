"use client";

import { useSyncExternalStore } from "react";
import type { BuilderComponentKey, BuilderProduct, BuilderSelection } from "@/types/pc-builder";

/*
 * The customer's PC build, kept in localStorage so it survives reloads and
 * the trip through login. "Save Build" stores it in the account via the API.
 */

const STORAGE_KEY = "mm-pc-build";
const EMPTY: BuilderSelection = {};

let state: BuilderSelection = EMPTY;
let hydrated = false;
const listeners = new Set<() => void>();

function readStorage() {
  if (hydrated || typeof window === "undefined") {
    return;
  }
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    state = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as BuilderSelection) : EMPTY;
  } catch {
    state = EMPTY;
  }
}

function setState(next: BuilderSelection) {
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
  // Keep several open tabs in step.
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

export const buildActions = {
  select(key: BuilderComponentKey, product: BuilderProduct) {
    readStorage();
    setState({ ...state, [key]: product });
  },
  remove(key: BuilderComponentKey) {
    readStorage();
    const next = { ...state };
    delete next[key];
    setState(next);
  },
  clear() {
    setState(EMPTY);
  },
};

export function useBuild(): BuilderSelection {
  return useSyncExternalStore(
    subscribe,
    () => {
      readStorage();
      return state;
    },
    () => EMPTY,
  );
}

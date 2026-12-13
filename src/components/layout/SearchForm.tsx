"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Form from "next/form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { ProductImage } from "@/components/product/ProductImage";
import { productHref, stockLabels } from "@/lib/catalog";
import { formatBdt } from "@/lib/format";
import { SEARCH_MIN_LENGTH } from "@/lib/site";
import type { SearchSuggestions, StockStatus } from "@/types/product";

/** Pause in typing before suggestions are requested. */
const DEBOUNCE_MS = 200;

const badgeTone: Record<StockStatus, string> = {
  in_stock: "bg-success/10 text-success",
  out_of_stock: "bg-danger/10 text-danger",
  pre_order: "bg-primary/10 text-primary",
  upcoming: "bg-muted/10 text-muted",
};

type SearchFormProps = {
  className?: string;
  defaultValue?: string;
  autoFocus?: boolean;
  /** Called after submit or picking a suggestion, e.g. to close the mobile search. */
  onSubmitted?: () => void;
  /** "button": blue labelled Search button · "icon": magnifier inside the box (store header). */
  variant?: "button" | "icon";
};

/**
 * Product search. Typing shows live suggestions from GET /api/search
 * (arrow keys + Enter pick one); submitting goes to /search?q=… for all results.
 */
export function SearchForm({
  className = "",
  defaultValue = "",
  autoFocus,
  onSubmitted,
  variant = "button",
}: SearchFormProps) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue);
  const [results, setResults] = useState<SearchSuggestions | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const requestRef = useRef<AbortController | null>(null);
  const cacheRef = useRef(new Map<string, SearchSuggestions>());
  const listboxId = useId();

  const query = value.trim();
  const ready = query.length >= SEARCH_MIN_LENGTH;
  const items = ready ? (results?.items ?? []) : [];
  const showPanel = open && ready && (results !== null || loading);
  const optionId = (index: number) => `${listboxId}-${index}`;

  const cancelRequest = () => {
    window.clearTimeout(timerRef.current);
    requestRef.current?.abort();
  };

  const requestSuggestions = (nextQuery: string) => {
    cancelRequest();
    const key = nextQuery.toLowerCase();
    const cached = cacheRef.current.get(key);
    if (cached) {
      setResults(cached);
      setLoading(false);
      return;
    }
    setLoading(true);
    timerRef.current = window.setTimeout(async () => {
      const controller = new AbortController();
      requestRef.current = controller;
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(nextQuery)}`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Search failed: ${response.status}`);
        }
        const data = (await response.json()) as SearchSuggestions;
        cacheRef.current.set(key, data);
        setResults(data);
        setActiveIndex(-1);
        setLoading(false);
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setLoading(false);
        }
      }
    }, DEBOUNCE_MS);
  };

  const onChange = (next: string) => {
    setValue(next);
    setOpen(true);
    setActiveIndex(-1);
    const nextQuery = next.trim();
    if (nextQuery.length >= SEARCH_MIN_LENGTH) {
      requestSuggestions(nextQuery);
    } else {
      cancelRequest();
      setLoading(false);
    }
  };

  const close = () => {
    setOpen(false);
    setActiveIndex(-1);
  };

  const finish = () => {
    close();
    onSubmitted?.();
  };

  const clear = () => {
    cancelRequest();
    setValue("");
    setLoading(false);
    close();
    inputRef.current?.focus();
  };

  // Click / tap outside closes the suggestions.
  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // Keep the keyboard-highlighted row in view inside the scrolling list.
  useEffect(() => {
    if (activeIndex >= 0) {
      document.getElementById(`${listboxId}-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex, listboxId]);

  useEffect(() => () => cancelRequestOnUnmount(timerRef, requestRef), []);

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!showPanel) {
        if (ready && results) {
          setOpen(true);
        }
        return;
      }
      if (items.length === 0) {
        return;
      }
      event.preventDefault();
      // Cycle input → first … last → input (index -1 is the text field itself).
      const last = items.length - 1;
      const down = event.key === "ArrowDown";
      setActiveIndex((index) =>
        down ? (index >= last ? -1 : index + 1) : index === -1 ? last : index - 1,
      );
    } else if (event.key === "Enter" && showPanel && items[activeIndex]) {
      event.preventDefault();
      router.push(productHref(items[activeIndex].slug));
      finish();
    } else if (event.key === "Escape" && showPanel) {
      // Close the list first; a second Escape clears the field as usual.
      event.preventDefault();
      close();
    }
  };

  const status =
    results === null
      ? "Searching…"
      : results.total === 0
        ? `No products found for “${results.query}”`
        : `Showing ${results.items.length} out of ${results.total} products`;

  return (
    <div
      ref={rootRef}
      className={`relative w-full ${className}`}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          close();
        }
      }}
    >
      <Form
        action="/search"
        role="search"
        onSubmit={finish}
        className="flex h-10 w-full overflow-hidden rounded-md border border-border bg-white transition-shadow focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25"
      >
        <input
          ref={inputRef}
          type="search"
          name="q"
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          autoFocus={autoFocus}
          autoComplete="off"
          enterKeyHint="search"
          placeholder="Type a product, brand or model..."
          aria-label="Search products"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showPanel}
          aria-controls={showPanel && items.length > 0 ? listboxId : undefined}
          aria-activedescendant={showPanel && activeIndex >= 0 ? optionId(activeIndex) : undefined}
          className="min-h-0 min-w-0 flex-1 border-0 bg-white px-3 text-sm text-foreground outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:appearance-none"
        />
        {value && (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className="flex h-full w-9 shrink-0 items-center justify-center text-primary transition-colors hover:text-navy focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary"
          >
            <X className="h-4 w-4" strokeWidth={2.5} aria-hidden />
          </button>
        )}
        {variant === "icon" ? (
          <button
            type="submit"
            aria-label="Search"
            className="flex h-full w-11 shrink-0 items-center justify-center text-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary"
          >
            <Search className="h-5 w-5" strokeWidth={2.25} aria-hidden />
          </button>
        ) : (
          <button
            type="submit"
            className="flex h-full shrink-0 items-center gap-2 bg-primary px-4 text-xs font-bold text-white transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white"
          >
            <Search className="h-4 w-4" strokeWidth={2.25} aria-hidden />
            Search
          </button>
        )}
      </Form>

      {showPanel && (
        <div className="absolute inset-x-0 top-full z-[60] mt-1 animate-drop-in overflow-hidden rounded-md border border-border bg-white shadow-[0_12px_32px_rgba(9,43,80,0.16)] motion-reduce:animate-none">
          <div className="flex items-center justify-between gap-3 border-b border-border bg-primary/5 px-4 py-2.5 text-[13px] sm:text-sm">
            <p className="min-w-0 truncate font-semibold text-primary" role="status">
              {status}
            </p>
            {results && results.total > 0 && (
              <Link
                href={`/search?q=${encodeURIComponent(query)}`}
                onClick={finish}
                className="shrink-0 font-semibold text-primary hover:underline"
              >
                View All
              </Link>
            )}
          </div>

          {items.length > 0 && (
            <ul
              id={listboxId}
              role="listbox"
              aria-label="Product suggestions"
              className={`max-h-[min(65vh,30rem)] overflow-y-auto overscroll-contain transition-opacity ${
                loading ? "opacity-60" : ""
              }`}
            >
              {items.map((item, index) => {
                const isActive = index === activeIndex;
                return (
                  <li
                    key={item.id}
                    id={optionId(index)}
                    role="option"
                    aria-selected={isActive}
                    className="border-b border-border last:border-b-0"
                    onPointerMove={() => setActiveIndex(index)}
                  >
                    <Link
                      href={productHref(item.slug)}
                      tabIndex={-1}
                      onClick={finish}
                      className={`flex items-center gap-3 px-3 py-2.5 transition-colors sm:px-4 sm:py-3 ${
                        isActive ? "bg-background" : "bg-white"
                      }`}
                    >
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded border border-border bg-white p-1">
                        <ProductImage
                          src={item.image}
                          alt=""
                          width={48}
                          height={48}
                          sizes="48px"
                          className="max-h-full w-auto object-contain"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-[13px] font-medium leading-snug text-foreground sm:text-sm">
                          {item.name}
                        </span>
                        <span className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-[13px]">
                          <span className="font-semibold text-foreground">{formatBdt(item.price)}</span>
                          {item.originalPrice > item.price && (
                            <s className="text-muted">{formatBdt(item.originalPrice)}</s>
                          )}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 whitespace-nowrap rounded px-2 py-1 text-[11px] font-semibold sm:text-xs ${badgeTone[item.stockStatus]}`}
                      >
                        {stockLabels[item.stockStatus]}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function cancelRequestOnUnmount(
  timerRef: { current: number | undefined },
  requestRef: { current: AbortController | null },
) {
  window.clearTimeout(timerRef.current);
  requestRef.current?.abort();
}

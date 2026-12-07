"use client";

import { useRef, useState } from "react";
import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import type { SortKey } from "@/types/listing";
import { SORT_OPTIONS } from "@/lib/listing";
import { useListing } from "@/components/category/ListingProvider";

/** Search within the category + sort; “Filters” opens the drawer below lg. */
export function ListingToolbar({ activeFilterCount }: { activeFilterCount: number }) {
  const { query, navigate, setMobileFiltersOpen, mobileFiltersOpen } = useListing();

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-md border border-border bg-white p-2.5 shadow-sm sm:flex-nowrap sm:gap-3 sm:p-3">
      <SearchWithin initial={query.q} />

      <button
        type="button"
        onClick={() => setMobileFiltersOpen(true)}
        aria-expanded={mobileFiltersOpen}
        aria-controls="mobile-filters"
        className="relative flex h-10 flex-1 items-center justify-center gap-2 rounded border border-border px-3 text-sm font-medium text-foreground hover:border-primary hover:text-primary sm:flex-none lg:hidden"
      >
        <SlidersHorizontal className="h-4 w-4" aria-hidden />
        Filters
        {activeFilterCount > 0 && (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-white">
            {activeFilterCount}
          </span>
        )}
      </button>

      <label className="relative flex-1 sm:w-48 sm:flex-none">
        <span className="sr-only">Sort products</span>
        <select
          value={query.sort}
          onChange={(e) =>
            navigate((current) => ({ ...current, sort: e.target.value as SortKey }))
          }
          className="h-10 w-full cursor-pointer appearance-none rounded border border-border bg-white pl-3 pr-9 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground"
          aria-hidden
        />
      </label>
    </div>
  );
}

function SearchWithin({ initial }: { initial: string }) {
  const { navigate } = useListing();
  const [value, setValue] = useState(initial);
  const [syncedInitial, setSyncedInitial] = useState(initial);
  const timer = useRef<number | undefined>(undefined);

  // Cleared elsewhere (chip / Clear All): reset the box without remounting it,
  // so typing never loses focus when a debounced search commits.
  if (initial !== syncedInitial) {
    setSyncedInitial(initial);
    if (initial === "") {
      setValue("");
    }
  }

  const commit = (next: string) => {
    window.clearTimeout(timer.current);
    const q = next.trim();
    if (q !== initial) {
      navigate((current) => ({ ...current, q }));
    }
  };

  return (
    <form
      role="search"
      className="relative w-full sm:flex-1"
      onSubmit={(e) => {
        e.preventDefault();
        commit(value);
      }}
    >
      <label htmlFor="listing-search" className="sr-only">
        Search in this category
      </label>
      <input
        id="listing-search"
        type="search"
        value={value}
        placeholder="Search by product name..."
        onChange={(e) => {
          const next = e.target.value;
          setValue(next);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => commit(next), 450);
        }}
        className="h-10 w-full rounded border border-border bg-white pl-3 pr-10 text-sm text-foreground outline-none placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded text-muted hover:text-primary"
      >
        <Search className="h-4 w-4" aria-hidden />
      </button>
    </form>
  );
}

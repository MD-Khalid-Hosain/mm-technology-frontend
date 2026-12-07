"use client";

import { X } from "lucide-react";
import type { Facet } from "@/types/listing";
import { formatBdt } from "@/lib/format";
import { clearFilters, hasActiveFilters } from "@/lib/listing";
import { useListing } from "@/components/category/ListingProvider";

/** Removable chips for every applied filter (useful when the sidebar is hidden on mobile). */
export function ActiveFilters({ facets }: { facets: Facet[] }) {
  const { query, navigate, toggleFilter } = useListing();

  if (!hasActiveFilters(query)) {
    return null;
  }

  const chips: { id: string; label: string; remove: () => void }[] = [];

  if (query.q) {
    chips.push({
      id: "q",
      label: `“${query.q}”`,
      remove: () => navigate((current) => ({ ...current, q: "" })),
    });
  }
  if (query.minPrice !== null || query.maxPrice !== null) {
    const from = query.minPrice !== null ? formatBdt(query.minPrice) : "Any";
    const to = query.maxPrice !== null ? formatBdt(query.maxPrice) : "Any";
    chips.push({
      id: "price",
      label: `${from} – ${to}`,
      remove: () => navigate((current) => ({ ...current, minPrice: null, maxPrice: null })),
    });
  }
  for (const [key, values] of Object.entries(query.filters)) {
    const facet = facets.find((f) => f.key === key);
    for (const value of values) {
      const option = facet?.options.find((o) => o.value === value);
      chips.push({
        id: `${key}:${value}`,
        label: option?.label ?? value,
        remove: () => toggleFilter(key, value),
      });
    }
  }

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <ul className="contents" aria-label="Applied filters">
        {chips.map((chip) => (
          <li key={chip.id}>
            <button
              type="button"
              onClick={chip.remove}
              className="flex h-8 items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 pl-3 pr-2 text-[13px] text-primary hover:border-primary"
            >
              {chip.label}
              <X className="h-3.5 w-3.5" aria-hidden />
              <span className="sr-only">Remove filter</span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => navigate(clearFilters)}
        className="h-8 px-2 text-[13px] font-medium text-muted underline-offset-2 hover:text-primary hover:underline"
      >
        Clear all
      </button>
    </div>
  );
}

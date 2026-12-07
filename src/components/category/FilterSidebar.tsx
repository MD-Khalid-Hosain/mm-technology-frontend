"use client";

import type { Facet } from "@/types/listing";
import { clearFilters, hasActiveFilters } from "@/lib/listing";
import { FilterSections } from "@/components/category/FilterSections";
import { useListing } from "@/components/category/ListingProvider";

/** Desktop (lg+) sticky filter card; body scrolls, header and footer stay put. */
export function FilterSidebar({
  facets,
  priceBounds,
}: {
  facets: Facet[];
  priceBounds: { min: number; max: number };
}) {
  const { query, navigate } = useListing();
  const active = hasActiveFilters(query);
  const clear = () => navigate(clearFilters);

  return (
    <aside
      aria-label="Product filters"
      className="sticky top-[81px] hidden max-h-[calc(100vh-97px)] flex-col rounded-md border border-border bg-white shadow-sm lg:flex xl:top-[125px] xl:max-h-[calc(100vh-141px)]"
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-base font-bold text-foreground">Filters</h2>
        <button
          type="button"
          onClick={clear}
          disabled={!active}
          className="text-[13px] font-medium text-primary hover:underline disabled:cursor-default disabled:text-muted disabled:no-underline"
        >
          Clear All
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
        <FilterSections facets={facets} priceBounds={priceBounds} />
      </div>

      <div className="border-t border-border p-3">
        <button
          type="button"
          onClick={clear}
          disabled={!active}
          className="h-10 w-full rounded bg-navy text-sm font-semibold text-white transition-colors hover:bg-navy/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Clear All
        </button>
      </div>
    </aside>
  );
}

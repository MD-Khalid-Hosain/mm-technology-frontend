"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2, Search, X } from "lucide-react";
import { SelectControl, controlClass, type SelectOption } from "./fields";
import { useUrlParams } from "./use-url-params";
import { cx } from "./cx";

export type TableFilter = {
  /** URL parameter, e.g. "status". */
  param: string;
  /** Used for the "All …" option and the accessible name. */
  label: string;
  options: SelectOption[];
};

const SEARCH_DELAY_MS = 350;

/**
 * Search box (`?q=`, debounced) and select filters above an admin list.
 * Must render below a <Suspense> boundary.
 */
export function TableToolbar({
  searchPlaceholder = "Search…",
  filters = [],
  actions,
}: {
  searchPlaceholder?: string;
  filters?: TableFilter[];
  /** Right-aligned extras, e.g. an Export button. */
  actions?: ReactNode;
}) {
  const { searchParams, setParams, pending } = useUrlParams();
  const urlQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);
  const timer = useRef<number | undefined>(undefined);

  // Follow the URL when it changes elsewhere (Clear filters, back button).
  const [seenUrlQuery, setSeenUrlQuery] = useState(urlQuery);
  if (urlQuery !== seenUrlQuery) {
    setSeenUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onSearch = (value: string) => {
    setQuery(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setParams({ q: value.trim() || null }), SEARCH_DELAY_MS);
  };

  const active = Boolean(urlQuery) || filters.some((filter) => searchParams.get(filter.param));
  // With many filters the search gets its own row until the screen is very wide.
  const many = filters.length > 2;

  return (
    <div
      className={cx(
        "flex flex-col gap-3 border-b border-border px-4 py-3.5 sm:px-5",
        many ? "2xl:flex-row 2xl:items-center" : "lg:flex-row lg:items-center",
      )}
    >
      <div className={cx("relative min-w-0", many ? "sm:max-w-md 2xl:w-80 2xl:flex-none" : "lg:max-w-sm lg:flex-1")}>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={2.25} aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(event) => onSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              window.clearTimeout(timer.current);
              setParams({ q: query.trim() || null });
            }
          }}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder.replace(/…$/, "")}
          className={cx(controlClass, "h-10 border-border pl-9 pr-9")}
        />
        {pending ? (
          <Loader2
            className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted motion-reduce:animate-none"
            strokeWidth={2.25}
            aria-label="Loading"
          />
        ) : null}
      </div>

      {filters.length > 0 || active || actions ? (
        <div className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
          {filters.map((filter) => (
            <SelectControl
              key={filter.param}
              aria-label={filter.label}
              value={searchParams.get(filter.param) ?? ""}
              onChange={(event) => setParams({ [filter.param]: event.target.value || null })}
              options={filter.options}
              placeholder={`All ${filter.label.toLowerCase()}`}
              className="min-w-0 sm:w-44"
            />
          ))}
          {active ? (
            <button
              type="button"
              onClick={() => {
                window.clearTimeout(timer.current);
                setParams(Object.fromEntries([["q", null], ...filters.map((filter) => [filter.param, null])]));
              }}
              className="col-span-2 inline-flex h-10 items-center justify-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-muted transition-colors hover:bg-background hover:text-foreground sm:justify-start"
            >
              <X className="h-4 w-4" strokeWidth={2.25} aria-hidden />
              Clear filters
            </button>
          ) : null}
          {actions ? <div className="col-span-2 flex items-center gap-2 lg:ml-auto">{actions}</div> : null}
        </div>
      ) : null}
    </div>
  );
}

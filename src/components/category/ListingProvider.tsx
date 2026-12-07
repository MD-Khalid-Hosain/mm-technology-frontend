"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useOptimistic,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import type { ListingQuery } from "@/types/listing";
import { listingQueryToSearch } from "@/lib/listing";

type ListingContextValue = {
  /** Current query (optimistically updated while the server responds). */
  query: ListingQuery;
  isPending: boolean;
  /**
   * Apply a change; the URL is the source of truth. Filter changes reset to page 1
   * unless `keepPage` is set.
   */
  navigate: (update: (query: ListingQuery) => ListingQuery, options?: { keepPage?: boolean }) => void;
  toggleFilter: (key: string, value: string) => void;
  mobileFiltersOpen: boolean;
  setMobileFiltersOpen: (open: boolean) => void;
};

const ListingContext = createContext<ListingContextValue | null>(null);

export function ListingProvider({
  basePath,
  fixedParams,
  query,
  children,
}: {
  basePath: string;
  /** Non-filter params kept on every URL (e.g. the PC Builder's chosen parts). */
  fixedParams?: Record<string, string>;
  query: ListingQuery;
  children: ReactNode;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [optimisticQuery, setOptimisticQuery] = useOptimistic(query);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const navigate = useCallback<ListingContextValue["navigate"]>(
    (update, options) => {
      const updated = update(optimisticQuery);
      const next = options?.keepPage ? updated : { ...updated, page: 1 };
      startTransition(() => {
        setOptimisticQuery(next);
        router.replace(`${basePath}${listingQueryToSearch(next, fixedParams)}`, { scroll: false });
      });
    },
    [basePath, fixedParams, optimisticQuery, router, setOptimisticQuery],
  );

  const toggleFilter = useCallback(
    (key: string, value: string) => {
      navigate((current) => {
        const selected = current.filters[key] ?? [];
        const values = selected.includes(value)
          ? selected.filter((v) => v !== value)
          : [...selected, value];
        const filters = { ...current.filters, [key]: values };
        if (values.length === 0) {
          delete filters[key];
        }
        return { ...current, filters };
      });
    },
    [navigate],
  );

  const value = useMemo(
    () => ({
      query: optimisticQuery,
      isPending,
      navigate,
      toggleFilter,
      mobileFiltersOpen,
      setMobileFiltersOpen,
    }),
    [optimisticQuery, isPending, navigate, toggleFilter, mobileFiltersOpen],
  );

  return <ListingContext.Provider value={value}>{children}</ListingContext.Provider>;
}

export function useListing() {
  const ctx = useContext(ListingContext);
  if (!ctx) {
    throw new Error("useListing must be used within ListingProvider");
  }
  return ctx;
}

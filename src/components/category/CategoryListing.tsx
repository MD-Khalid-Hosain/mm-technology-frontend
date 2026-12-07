import type { ReactNode } from "react";
import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProductGrid, ProductGridSkeleton } from "@/components/ui/ProductGrid";
import { ListingProvider } from "@/components/category/ListingProvider";
import { FilterSidebar } from "@/components/category/FilterSidebar";
import { MobileFilterDrawer } from "@/components/category/MobileFilterDrawer";
import { ListingToolbar } from "@/components/category/ListingToolbar";
import { ActiveFilters } from "@/components/category/ActiveFilters";
import { ListingResults, PerPageSelect } from "@/components/category/ListingResults";
import { Pagination } from "@/components/category/Pagination";
import { getCategoryListing } from "@/lib/api/catalog";
import { listingQueryToSearch, parseListingQuery, clearFilters } from "@/lib/listing";
import type { ListingQuery, ProductListing } from "@/types/listing";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Reads the URL (runtime data) inside the page's Suspense boundary. */
export async function CategoryListing({
  slug,
  basePath,
  searchParams,
}: {
  slug: string;
  basePath: string;
  searchParams: SearchParams;
}) {
  const query = parseListingQuery(await searchParams);
  const listing = await getCategoryListing(slug, query);

  return (
    <ListingLayout listing={listing} query={query} basePath={basePath}>
      <ProductGrid products={listing.products} layout="sidebar" variant="listing" />
    </ListingLayout>
  );
}

/**
 * Filter sidebar + toolbar + results + pagination around `children` (the
 * product grid, rendered only when the page has products). Shared by category
 * pages and the PC Builder's "Choose component" page.
 */
export function ListingLayout({
  listing,
  query,
  basePath,
  fixedParams,
  notice,
  emptyTitle = "No products match these filters",
  children,
}: {
  listing: ProductListing;
  query: ListingQuery;
  basePath: string;
  fixedParams?: Record<string, string>;
  /** Shown above the toolbar, e.g. the PC Builder compatibility note. */
  notice?: ReactNode;
  emptyTitle?: string;
  children: ReactNode;
}) {
  const effectiveQuery = { ...query, page: listing.page };
  const activeFilterCount =
    Object.values(query.filters).reduce((n, values) => n + values.length, 0) +
    (query.minPrice !== null || query.maxPrice !== null ? 1 : 0) +
    (query.q ? 1 : 0);
  const shownFrom = listing.total === 0 ? 0 : (listing.page - 1) * listing.perPage + 1;
  const shownTo = (listing.page - 1) * listing.perPage + listing.products.length;

  return (
    <ListingProvider basePath={basePath} fixedParams={fixedParams} query={effectiveQuery}>
      <div className="grid items-start gap-4 lg:grid-cols-[250px_minmax(0,1fr)] xl:gap-5">
        <FilterSidebar facets={listing.facets} priceBounds={listing.priceBounds} />

        <div className="min-w-0">
          {notice}
          <ListingToolbar activeFilterCount={activeFilterCount} />
          <ActiveFilters facets={listing.facets} />

          <ListingResults>
            {listing.products.length > 0 ? (
              children
            ) : (
              <EmptyState icon={PackageSearch} title={emptyTitle}>
                Try removing a filter or widening the price range.{" "}
                <Link
                  href={`${basePath}${listingQueryToSearch(clearFilters(effectiveQuery), fixedParams)}`}
                  className="font-medium text-primary hover:underline"
                >
                  Clear all filters
                </Link>
              </EmptyState>
            )}
          </ListingResults>

          {listing.total > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-[13px] text-muted">
                <PerPageSelect />
                <p role="status">
                  Showing {shownFrom}–{shownTo} out of {listing.total}{" "}
                  {listing.total === 1 ? "product" : "products"}
                </p>
              </div>
              <Pagination
                basePath={basePath}
                fixedParams={fixedParams}
                query={effectiveQuery}
                page={listing.page}
                pageCount={listing.pageCount}
              />
            </div>
          )}
        </div>
      </div>

      <MobileFilterDrawer
        facets={listing.facets}
        priceBounds={listing.priceBounds}
        total={listing.total}
      />
    </ListingProvider>
  );
}

export function CategoryListingSkeleton() {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[250px_minmax(0,1fr)] xl:gap-5">
      <div className="hidden h-[520px] animate-pulse rounded-md border border-border bg-white motion-reduce:animate-none lg:block" />
      <div>
        <div className="mb-3 h-[66px] rounded-md border border-border bg-white" />
        <ProductGridSkeleton count={8} layout="sidebar" />
      </div>
    </div>
  );
}

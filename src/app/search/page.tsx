import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchX } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProductGrid, ProductGridSkeleton } from "@/components/ui/ProductGrid";
import { SearchForm } from "@/components/layout/SearchForm";
import { searchProducts } from "@/lib/api/catalog";
import { pageTitleClass } from "@/lib/typography";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Container className="py-4 md:py-6">
      <h1 className={`mb-4 ${pageTitleClass}`}>Search products</h1>
      <Suspense fallback={<ProductGridSkeleton />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function SearchResults({ searchParams }: Pick<PageProps<"/search">, "searchParams">) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
  const results = query ? await searchProducts(query) : [];

  return (
    <>
      {/* key: reset the field when the query in the URL changes. */}
      <SearchForm key={query} defaultValue={query} className="mb-4 max-w-2xl" />

      {!query ? (
        <EmptyState icon={SearchX} title="Search for a product">
          Enter a product name, brand or model number above.
        </EmptyState>
      ) : results.length === 0 ? (
        <EmptyState icon={SearchX} title={`No results for “${query}”`}>
          Check the spelling or try a more general term, such as a brand name.
        </EmptyState>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted" role="status">
            {results.length} {results.length === 1 ? "result" : "results"} for “{query}”
          </p>
          <ProductGrid products={results} />
        </>
      )}
    </>
  );
}

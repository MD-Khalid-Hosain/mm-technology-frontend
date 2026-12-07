import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ListingQuery } from "@/types/listing";
import { listingQueryToSearch } from "@/lib/listing";

/** 1 … 4 5 6 … 11 — first, last and the current page ± 1. */
function pageItems(page: number, pageCount: number): (number | "gap")[] {
  const pages = new Set([1, pageCount, page - 1, page, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b);
  const items: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) items.push("gap");
    items.push(p);
  });
  return items;
}

const cell =
  "flex h-9 min-w-9 items-center justify-center border-l border-border px-2 text-[13px] first:border-l-0";

/** Crawlable page links (plain hrefs) for SEO. */
export function Pagination({
  basePath,
  fixedParams,
  query,
  page,
  pageCount,
}: {
  basePath: string;
  fixedParams?: Record<string, string>;
  query: ListingQuery;
  page: number;
  pageCount: number;
}) {
  if (pageCount <= 1) {
    return null;
  }
  const href = (p: number) => `${basePath}${listingQueryToSearch({ ...query, page: p }, fixedParams)}`;

  return (
    <nav aria-label="Pagination">
      <ul className="flex overflow-hidden rounded border border-border bg-white">
        <li className="contents">
          {page > 1 ? (
            <Link href={href(page - 1)} className={`${cell} text-foreground hover:bg-background`} aria-label="Previous page">
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </Link>
          ) : (
            <span className={`${cell} text-border`} aria-hidden>
              <ChevronLeft className="h-4 w-4" />
            </span>
          )}
        </li>
        {pageItems(page, pageCount).map((item, i) =>
          item === "gap" ? (
            <li key={`gap-${i}`} className={`${cell} text-muted`} aria-hidden>
              …
            </li>
          ) : (
            <li key={item} className="contents">
              <Link
                href={href(item)}
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                className={`${cell} ${
                  item === page
                    ? "bg-navy font-bold text-white"
                    : "text-foreground hover:bg-background hover:text-primary"
                }`}
              >
                {item}
              </Link>
            </li>
          ),
        )}
        <li className="contents">
          {page < pageCount ? (
            <Link href={href(page + 1)} className={`${cell} text-foreground hover:bg-background`} aria-label="Next page">
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Link>
          ) : (
            <span className={`${cell} text-border`} aria-hidden>
              <ChevronRight className="h-4 w-4" />
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}

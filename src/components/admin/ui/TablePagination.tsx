"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { SelectControl } from "./fields";
import { useUrlParams } from "./use-url-params";
import { cx } from "./cx";

/** Page numbers with gaps: 1 … 4 5 6 … 12. */
function pageList(page: number, pages: number): Array<number | "gap"> {
  const wanted = new Set([1, pages, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pages));
  const sorted = [...wanted].sort((a, b) => a - b);
  const list: Array<number | "gap"> = [];
  sorted.forEach((n, index) => {
    if (index > 0 && n - sorted[index - 1] > 1) {
      list.push("gap");
    }
    list.push(n);
  });
  return list;
}

const pageButton =
  "flex h-9 min-w-9 items-center justify-center rounded-md border px-2 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-45";

/**
 * "Showing 1–20 of 135", rows-per-page and page buttons (`?page=`, `?per_page=`).
 * Must render below a <Suspense> boundary.
 */
export function TablePagination({
  total,
  page,
  perPage,
  perPageOptions = [10, 20, 50, 100],
}: {
  total: number;
  page: number;
  perPage: number;
  perPageOptions?: number[];
}) {
  const { setParams } = useUrlParams();
  const pages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, page), pages);
  const from = total === 0 ? 0 : (current - 1) * perPage + 1;
  const to = Math.min(total, current * perPage);
  const goTo = (target: number) => setParams({ page: target === 1 ? null : target });

  return (
    <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="flex items-center gap-3 text-sm text-muted">
        <p>
          Showing <span className="font-semibold text-foreground">{from}</span>–
          <span className="font-semibold text-foreground">{to}</span> of{" "}
          <span className="font-semibold text-foreground">{total.toLocaleString("en-BD")}</span>
        </p>
        <SelectControl
          aria-label="Rows per page"
          value={String(perPage)}
          onChange={(event) => setParams({ per_page: event.target.value })}
          options={perPageOptions.map((n) => ({ value: String(n), label: `${n} / page` }))}
          className="w-32"
        />
      </div>

      <nav aria-label="Pagination" className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => goTo(current - 1)}
          disabled={current <= 1}
          aria-label="Previous page"
          className={cx(pageButton, "border-border bg-white text-foreground hover:border-primary hover:text-primary")}
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2.25} aria-hidden />
        </button>
        <span className="px-2 text-sm text-muted sm:hidden">
          Page {current} of {pages}
        </span>
        {pageList(current, pages).map((item, index) =>
          item === "gap" ? (
            <span key={`gap-${index}`} className="hidden px-1 text-sm text-muted sm:inline" aria-hidden>
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => goTo(item)}
              aria-current={item === current ? "page" : undefined}
              aria-label={`Page ${item}`}
              className={cx(
                pageButton,
                "hidden sm:flex",
                item === current
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-white text-foreground hover:border-primary hover:text-primary",
              )}
            >
              {item}
            </button>
          ),
        )}
        <button
          type="button"
          onClick={() => goTo(current + 1)}
          disabled={current >= pages}
          aria-label="Next page"
          className={cx(pageButton, "border-border bg-white text-foreground hover:border-primary hover:text-primary")}
        >
          <ChevronRight className="h-4 w-4" strokeWidth={2.25} aria-hidden />
        </button>
      </nav>
    </div>
  );
}

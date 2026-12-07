import type { ReactNode } from "react";
import { Star } from "lucide-react";
import type { ContentSection, ProductRating, SpecGroup } from "@/types/product";

/** Titled block inside the product details card; `id` is the tab target. */
export function DetailSection({
  id,
  title,
  action,
  children,
}: {
  id: string;
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      tabIndex={-1}
      className="scroll-mt-[120px] border-t outline-none border-border p-4 first-of-type:border-t-0 md:p-5 xl:scroll-mt-[165px]"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id={`${id}-title`} className="text-sm font-bold uppercase tracking-wide text-foreground">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function SpecificationTable({ groups }: { groups: SpecGroup[] }) {
  return (
    <div className="overflow-x-auto rounded border border-border">
      <table className="w-full min-w-[320px] border-collapse text-[13px] leading-relaxed">
        {groups.map((group) => (
          <tbody key={group.title}>
            <tr>
              <th
                colSpan={2}
                scope="colgroup"
                className="border-t border-border bg-background px-3 py-2 text-left font-semibold text-foreground first:border-t-0"
              >
                {group.title}
              </th>
            </tr>
            {group.rows.map((row) => (
              <tr key={row.label} className="border-t border-border">
                <th
                  scope="row"
                  className="w-[38%] px-3 py-2.5 text-left align-top font-normal text-muted md:w-[32%]"
                >
                  {row.label}
                </th>
                <td className="px-3 py-2.5 align-top font-medium text-foreground">
                  {row.value.split("\n").map((line, index) => (
                    <span key={index} className="block">
                      {line}
                    </span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}

export function DescriptionContent({ sections }: { sections: ContentSection[] }) {
  return (
    <div className="space-y-4 text-sm leading-7 text-foreground/85">
      {sections.map((section) => (
        <div key={section.heading}>
          <h3 className="mb-1.5 text-base font-semibold text-foreground">{section.heading}</h3>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 40)} className="mb-3 last:mb-0">
              {paragraph}
            </p>
          ))}
        </div>
      ))}
    </div>
  );
}

export function RatingStars({
  rating,
  className = "h-3.5 w-3.5",
}: {
  rating: ProductRating;
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label={`Rated ${rating.average.toFixed(1)} out of 5`}
      className="inline-flex items-center gap-0.5"
    >
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          aria-hidden
          className={`${className} ${index < Math.round(rating.average) ? "fill-brand-gold text-brand-gold" : "fill-border text-border"}`}
        />
      ))}
    </span>
  );
}

export function ReviewsSummary({ rating }: { rating: ProductRating }) {
  if (rating.count === 0) {
    return (
      <div className="flex flex-col items-center rounded-md bg-background px-4 py-8 text-center">
        <Star className="mb-2 h-7 w-7 fill-border text-border" aria-hidden />
        <p className="text-sm font-semibold text-foreground">No reviews yet</p>
        <p className="mt-1 text-xs text-muted">Be the first to share your thoughts about this product.</p>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3 rounded-md bg-background px-4 py-5">
      <span className="text-3xl font-bold text-foreground">{rating.average.toFixed(1)}</span>
      <div>
        <RatingStars rating={rating} className="h-4 w-4" />
        <p className="mt-1 text-xs text-muted">
          Based on {rating.count} {rating.count === 1 ? "review" : "reviews"}
        </p>
      </div>
    </div>
  );
}

import Link from "next/link";
import { RichText } from "@/components/ui/RichText";
import { fillCategoryHtml, type CategorySeoValues } from "@/lib/category-seo";
import { isRichTextEmpty } from "@/lib/rich-text";
import type { Category } from "@/types/category";
import type { Product } from "@/types/product";
import { productHref } from "@/lib/catalog";
import { formatBdt } from "@/lib/format";

/** Bottom SEO text (long-form category content) + auto-generated price list, below the product grid. */
export function CategorySeo({
  category,
  priceList,
  values,
}: {
  category: Category;
  priceList: Product[];
  /** Fills the placeholders in the admin-written text. */
  values: CategorySeoValues;
}) {
  const hasText = !isRichTextEmpty(category.seoContent);
  if (!hasText && priceList.length < 3) {
    return null;
  }

  return (
    <section
      aria-label={`About ${category.name}`}
      className="mt-5 rounded-lg bg-white p-4 shadow-[0_1px_3px_rgba(16,24,40,0.06)] sm:p-5 md:px-6 md:py-6"
    >
      {hasText ? (
        <RichText
          html={category.seoContent ?? ""}
          className="rich-text-section"
          transform={(html) => fillCategoryHtml(html, values)}
        />
      ) : null}

      {priceList.length >= 3 && (
        <div className={hasText ? "mt-7" : ""}>
          <h2 className="mb-3.5 text-base font-semibold leading-snug text-foreground md:text-lg">
            {category.name} Price List in Bangladesh
          </h2>
          <div className="overflow-x-auto rounded border border-border">
            <table className="w-full min-w-[480px] border-collapse text-[13px] leading-snug">
              <thead className="bg-background text-left text-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Product
                  </th>
                  <th scope="col" className="w-32 px-3 py-2.5 text-right font-semibold">
                    Price
                  </th>
                </tr>
              </thead>
              <tbody>
                {priceList.map((product) => (
                  <tr key={product.id} className="border-t border-border">
                    <td className="px-3 py-2">
                      <Link href={productHref(product.slug)} className="text-primary hover:underline">
                        {product.name}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-foreground">
                      {formatBdt(product.price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

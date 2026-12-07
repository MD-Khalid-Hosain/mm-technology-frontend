import Link from "next/link";
import type { Category } from "@/types/category";
import type { Product } from "@/types/product";
import { productHref } from "@/lib/catalog";
import { formatBdt } from "@/lib/format";

/** Long-form category content + auto-generated price list, below the product grid. */
export function CategorySeo({
  category,
  priceList,
}: {
  category: Category;
  priceList: Product[];
}) {
  const sections = category.seoContent ?? [];
  if (sections.length === 0 && priceList.length < 3) {
    return null;
  }

  return (
    <section
      aria-label={`About ${category.name}`}
      className="mt-6 rounded-md border border-border bg-white p-4 text-sm leading-7 text-foreground/85 md:p-6"
    >
      {sections.map((section) => (
        <div key={section.heading} className="mb-5 last:mb-0">
          <h2 className="mb-2 text-base font-bold text-foreground md:text-lg">{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 40)} className="mb-3 last:mb-0">
              {paragraph}
            </p>
          ))}
        </div>
      ))}

      {priceList.length >= 3 && (
        <div className={sections.length > 0 ? "mt-6" : ""}>
          <h2 className="mb-3 text-base font-bold text-foreground md:text-lg">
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

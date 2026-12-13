import { Fragment } from "react";
import Link from "next/link";
import type { Category } from "@/types/category";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { ExpandableContent } from "@/components/ui/ExpandableContent";
import { RichText } from "@/components/ui/RichText";
import { categoryHref } from "@/lib/catalog";
import { defaultCategoryIntro, fillCategoryHtml, type CategorySeoValues } from "@/lib/category-seo";
import { isRichTextEmpty } from "@/lib/rich-text";

type CategoryHeaderProps = {
  category: Category;
  trail: Category[];
  /** Fills the placeholders in the top SEO text. */
  values: CategorySeoValues;
};

/** White intro band: breadcrumb, “… Price in Bangladesh”, top SEO text, sub-category links. */
export function CategoryHeader({ category, trail, values }: CategoryHeaderProps) {
  const hasText = !isRichTextEmpty(category.description);

  return (
    <div className="border-b border-border bg-white">
      <Container className="py-3 md:py-4">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            ...trail.map((c) => ({ label: c.name, href: categoryHref(c) })),
          ]}
        />
        <h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl">
          {category.name} Price in Bangladesh
        </h1>
        {hasText ? (
          <ExpandableContent className="mt-1.5 max-w-5xl" collapsedClassName="max-h-[4.1rem] md:max-h-[4.6rem]">
            <RichText
              html={category.description ?? ""}
              variant="compact"
              className="rich-text-intro"
              transform={(html) => fillCategoryHtml(html, values)}
            />
          </ExpandableContent>
        ) : (
          <p className="mt-1.5 max-w-5xl text-[13px] leading-relaxed text-muted md:text-sm">
            {defaultCategoryIntro(values)}
          </p>
        )}

        {category.children && category.children.length > 0 && (
          <nav aria-label={`${category.name} sub-categories`} className="mt-3">
            <ul className="flex flex-wrap items-center gap-y-1 text-[13px]">
              {category.children.map((child, index) => (
                <Fragment key={child.slug}>
                  {index > 0 && (
                    <li aria-hidden className="mx-2.5 h-3.5 w-px bg-border" />
                  )}
                  <li>
                    <Link href={categoryHref(child)} className="text-primary hover:underline">
                      {child.name}
                    </Link>
                  </li>
                </Fragment>
              ))}
            </ul>
          </nav>
        )}
      </Container>
    </div>
  );
}

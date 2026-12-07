import type { ReactNode } from "react";
import type { Product } from "@/types/product";
import { Container } from "@/components/ui/Container";
import { ProductSlider } from "@/components/home/ProductSlider";

type ProductCarouselSectionProps = {
  id: string;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  meta?: ReactNode;
  viewAllHref?: string;
  products: Product[];
  variant?: "flash" | "standard";
};

export function ProductCarouselSection({
  id,
  title,
  subtitle,
  icon,
  meta,
  viewAllHref,
  products,
  variant = "standard",
}: ProductCarouselSectionProps) {
  const titleId = `${id}-title`;

  return (
    <section id={id} aria-labelledby={titleId} className="scroll-mt-28 py-3 md:py-5">
      <Container>
        <ProductSlider
          title={title}
          titleId={titleId}
          subtitle={subtitle}
          icon={icon}
          meta={meta}
          viewAllHref={viewAllHref}
          products={products}
          variant={variant}
        />
      </Container>
    </section>
  );
}

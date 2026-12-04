import type { Product } from "@/types/product";
import { Container } from "@/components/ui/Container";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ProductSlider } from "@/components/home/ProductSlider";

type ProductCarouselSectionProps = {
  title: string;
  subtitle?: string;
  products: Product[];
  variant?: "flash" | "standard";
};

export function ProductCarouselSection({
  title,
  subtitle,
  products,
  variant = "standard",
}: ProductCarouselSectionProps) {
  return (
    <section className="py-3 md:py-5">
      <Container>
        <SectionHeader
          title={title}
          subtitle={subtitle}
          accent={variant === "flash" ? "orange" : "default"}
        />
        <ProductSlider products={products} variant={variant} />
      </Container>
    </section>
  );
}
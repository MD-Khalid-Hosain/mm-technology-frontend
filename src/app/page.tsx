import { HeroSection } from "@/components/home/HeroSection";
import { CategorySection } from "@/components/home/CategorySection";
import { ProductCarouselSection } from "@/components/home/ProductCarouselSection";
import { StoreTrustSection } from "@/components/home/StoreTrustSection";
import {
  bestSellingProducts,
  featuredProducts,
  flashSaleProducts,
  latestProducts,
} from "@/data/products";

export default function Home() {
  return (
    <>
      <HeroSection />
      <CategorySection />
      <ProductCarouselSection
        title="Flash Sale"
        products={flashSaleProducts}
        variant="flash"
      />
      <ProductCarouselSection
        title="Featured Products"
        subtitle="Hand-picked items for you"
        products={featuredProducts}
      />
      <ProductCarouselSection
        title="Latest Products"
        subtitle="Check out our newest arrivals"
        products={latestProducts}
      />
      <ProductCarouselSection
        title="Best Selling Products"
        subtitle="Top picks loved by customers"
        products={bestSellingProducts}
      />
      <StoreTrustSection />
    </>
  );
}
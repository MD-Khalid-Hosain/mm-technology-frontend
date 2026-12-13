import { Zap } from "lucide-react";
import { HeroSection } from "@/components/home/HeroSection";
import { CategorySection } from "@/components/home/CategorySection";
import { ProductCarouselSection } from "@/components/home/ProductCarouselSection";
import { FlashSaleCountdown } from "@/components/home/FlashSaleCountdown";
import { StoreTrustSection } from "@/components/home/StoreTrustSection";
import { ToolsSection } from "@/components/home/ToolsSection";
import { homeTools } from "@/data/homeTools";
import {
  getFeaturedCategories,
  getFlashSale,
  getSectionProducts,
} from "@/lib/api/catalog";

export default async function Home() {
  const [featuredCategories, flashSale, featured, latest, bestSelling] = await Promise.all([
    getFeaturedCategories(),
    getFlashSale(),
    getSectionProducts("featured"),
    getSectionProducts("latest"),
    getSectionProducts("best-selling"),
  ]);

  return (
    <>
      <h1 className="sr-only">MM Technology – Computer &amp; IT Products in Bangladesh</h1>
      <HeroSection />
      <ToolsSection tools={homeTools} />
      <CategorySection categories={featuredCategories} />
      <ProductCarouselSection
        id="flash-sale"
        title="Flash Sale"
        icon={<Zap className="h-5 w-5 fill-brand-orange text-brand-orange" aria-hidden />}
        meta={<FlashSaleCountdown endsAt={flashSale.endsAt} />}
        products={flashSale.products}
        variant="flash"
        viewAllHref="#"
      />
      <ProductCarouselSection
        id="featured-products"
        title="Featured Products"
        subtitle="Hand-picked items for you"
        products={featured}
        viewAllHref="#"
      />
      <ProductCarouselSection
        id="latest-products"
        title="Latest Products"
        subtitle="Check out our newest arrivals"
        products={latest}
        viewAllHref="#"
      />
      <ProductCarouselSection
        id="best-selling"
        title="Best Selling Products"
        subtitle="Top picks loved by customers"
        products={bestSelling}
        viewAllHref="#"
      />
      <StoreTrustSection />
    </>
  );
}

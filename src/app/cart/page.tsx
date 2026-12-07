import type { Metadata } from "next";
import { CartView } from "@/components/cart/CartView";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { pageTitleClass } from "@/lib/typography";

export const metadata: Metadata = {
  title: "Shopping Cart",
  robots: { index: false, follow: true },
};

/** The cart lives in the browser (localStorage); prices come from POST /api/cart/quote. */
export default function CartPage() {
  return (
    <Container className="py-4 md:py-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Shopping Cart" }]} />
      <h1 className={`${pageTitleClass} mb-4`}>Shopping Cart</h1>
      <CartView />
    </Container>
  );
}

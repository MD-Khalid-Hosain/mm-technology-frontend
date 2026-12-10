import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { paymentMethods, shippingMethods } from "@/data/checkout";
import { getAccountOverview, requireSession } from "@/lib/api/account";
import { pageTitleClass } from "@/lib/typography";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <Container className="py-4 md:py-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Shopping Cart", href: "/cart" }, { label: "Checkout" }]} />
      <h1 className={`${pageTitleClass} mb-4`}>Checkout</h1>
      <Suspense fallback={<div className="h-[560px] animate-pulse rounded-lg border border-border bg-white motion-reduce:animate-none" aria-hidden />}>
        <Checkout />
      </Suspense>
    </Container>
  );
}

/** Checkout needs an account (saved address, reward points, order history). */
async function Checkout() {
  const { token, session } = await requireSession("/checkout");
  const overview = await getAccountOverview(token, session);
  return (
    <CheckoutForm
      customer={session.customer}
      savedAddress={overview.address}
      shippingMethods={shippingMethods}
      paymentMethods={paymentMethods}
    />
  );
}

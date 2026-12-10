import type { ReactNode } from "react";
import { Header } from "@/components/layout/Header";
import { CategoryNavbar } from "@/components/layout/CategoryNavbar";
import { Footer } from "@/components/layout/Footer";
import { FloatingWidgets } from "@/components/layout/FloatingWidgets";
import { MobileNavShell } from "@/components/layout/MobileNavShell";
import { getCategoryTree } from "@/lib/api/catalog";

/** Storefront chrome: header, category menu, footer and mobile navigation. */
export default async function StoreLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const categories = await getCategoryTree();

  return (
    <>
      <a
        href="#main"
        className="sr-only z-[100] rounded bg-navy px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <MobileNavShell categories={categories}>
        <div className="sticky top-0 z-50 w-full shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
          <Header />
          <CategoryNavbar categories={categories} />
        </div>
        <main id="main" className="flex-1 pb-14 xl:pb-0">
          {children}
        </main>
        <Footer />
        <FloatingWidgets />
      </MobileNavShell>
    </>
  );
}

import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { CategoryNavbar } from "@/components/layout/CategoryNavbar";
import { Footer } from "@/components/layout/Footer";
import { FloatingWidgets } from "@/components/layout/FloatingWidgets";
import { MobileNavShell } from "@/components/layout/MobileNavShell";
import { getCategoryTree } from "@/lib/api/catalog";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

/* Fallback for the Taka sign (৳), which Inter does not include. Loaded on demand via unicode-range. */
const bengali = Noto_Sans_Bengali({
  variable: "--font-bengali",
  subsets: ["bengali"],
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "MM Technology | Computer & IT Products in Bangladesh",
    template: "%s | MM Technology",
  },
  description:
    "MM Technology — trusted retail computer shop in Bangladesh. Laptops, desktops, components, and accessories.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const categories = await getCategoryTree();

  return (
    <html lang="en" className={`${inter.variable} ${bengali.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">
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
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, Open_Sans } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { FloatingWidgets } from "@/components/layout/FloatingWidgets";
import { MobileNavShell } from "@/components/layout/MobileNavShell";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "MM Technology | Computer & IT Products in Bangladesh",
  description:
    "MM Technology — trusted retail computer shop in Bangladesh. Laptops, desktops, components, and accessories.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${openSans.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <MobileNavShell>
          <div className="sticky top-0 z-50 w-full shadow-[0_2px_8px_rgba(0,0,0,0.08)]">
            <Header />
            <Navbar />
          </div>
          <main className="flex-1 pb-14 lg:pb-0">{children}</main>
          <Footer />
          <FloatingWidgets />
        </MobileNavShell>
      </body>
    </html>
  );
}
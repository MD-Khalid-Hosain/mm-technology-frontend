import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";

/*
 * Root layout: document shell, fonts and global styles only.
 * The storefront chrome lives in (store)/layout.tsx; the admin panel in admin/layout.tsx.
 */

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

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${bengali.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">{children}</body>
    </html>
  );
}

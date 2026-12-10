import type { Metadata } from "next";
import type { ReactNode } from "react";

/** Admin area: own titles, never indexed. The store header and footer are not used here. */
export const metadata: Metadata = {
  title: {
    default: "Admin Panel",
    template: "%s | MM Technology Admin",
  },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children;
}

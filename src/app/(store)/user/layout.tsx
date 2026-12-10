import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AccountSidebar } from "@/components/account/AccountSidebar";
import { Container } from "@/components/ui/Container";

export const metadata: Metadata = {
  title: { default: "My Account", template: "%s | My Account | MM Technology" },
  robots: { index: false, follow: false },
};

/*
 * Customer account area (/user/*). The frame and navigation are static; each
 * page reads the session cookie inside its own Suspense boundary and sends
 * guests to /login?next=… .
 */
export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <Container className="py-4 md:py-6">
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-6">
        <AccountSidebar />
        <div className="min-w-0">{children}</div>
      </div>
    </Container>
  );
}

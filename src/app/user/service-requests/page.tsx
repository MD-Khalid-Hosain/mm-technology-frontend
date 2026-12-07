import type { Metadata } from "next";
import { Suspense } from "react";
import { Phone, Wrench } from "lucide-react";
import { AccountCard, AccountCardSkeleton } from "@/components/account/AccountCard";
import { requireSession } from "@/lib/api/account";
import { siteContact } from "@/lib/site";

export const metadata: Metadata = { title: "Service Requests" };

export default function ServiceRequestsPage() {
  return (
    <AccountCard title="Service Requests" titleAs="h1">
      <Suspense fallback={<AccountCardSkeleton className="h-52 border-0 shadow-none" />}>
        <ServiceRequests />
      </Suspense>
    </AccountCard>
  );
}

// Laravel: GET /api/account/service-requests → list; rendered here once available.
async function ServiceRequests() {
  await requireSession("/user/service-requests");
  return (
    <div className="flex flex-col items-center py-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-background text-muted">
        <Wrench className="h-7 w-7" strokeWidth={1.75} aria-hidden />
      </span>
      <p className="mt-3 font-semibold text-foreground">No service requests</p>
      <p className="mt-1 max-w-sm text-sm text-muted">
        Warranty claims and repair requests you make with us will be tracked here.
      </p>
      <a
        href={siteContact.hotlineHref}
        className="mt-5 flex h-10 items-center gap-2 rounded-md border border-primary px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
      >
        <Phone className="h-4 w-4" strokeWidth={2.25} aria-hidden />
        Need help? Call {siteContact.hotlineLabel}
      </a>
    </div>
  );
}

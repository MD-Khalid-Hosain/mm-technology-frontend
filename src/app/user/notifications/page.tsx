import type { Metadata } from "next";
import { Suspense } from "react";
import { Bell } from "lucide-react";
import { AccountCard, AccountCardSkeleton } from "@/components/account/AccountCard";
import { requireSession } from "@/lib/api/account";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <AccountCard title="Notifications" titleAs="h1">
      <Suspense fallback={<AccountCardSkeleton className="h-44 border-0 shadow-none" />}>
        <Notifications />
      </Suspense>
    </AccountCard>
  );
}

// Laravel: GET /api/account/notifications → list; rendered here once available.
async function Notifications() {
  await requireSession("/user/notifications");
  return (
    <div className="flex flex-col items-center py-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-background text-muted">
        <Bell className="h-7 w-7" strokeWidth={1.75} aria-hidden />
      </span>
      <p className="mt-3 font-semibold text-foreground">No notifications yet</p>
      <p className="mt-1 max-w-sm text-sm text-muted">Order updates, offers and service request news will appear here.</p>
    </div>
  );
}

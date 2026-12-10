import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Monitor } from "lucide-react";
import { AccountCard, AccountCardSkeleton } from "@/components/account/AccountCard";
import { getSavedBuilds, requireSession } from "@/lib/api/account";
import { formatBdt } from "@/lib/format";

export const metadata: Metadata = { title: "Saved PC Builds" };

const builderLink =
  "flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-navy";

export default function SavedBuildsPage() {
  return (
    <AccountCard
      title="Saved PC Builds"
      titleAs="h1"
      action={
        <Link href="/pc-builder" className="text-sm font-semibold text-primary hover:underline">
          Open PC Builder
        </Link>
      }
    >
      <Suspense fallback={<AccountCardSkeleton className="h-48 border-0 shadow-none" />}>
        <SavedBuilds />
      </Suspense>
    </AccountCard>
  );
}

async function SavedBuilds() {
  const { token, session } = await requireSession("/user/pc-builds");
  const builds = await getSavedBuilds(token, session);

  if (builds.length === 0) {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-background text-muted">
          <Monitor className="h-7 w-7" strokeWidth={1.75} aria-hidden />
        </span>
        <p className="mt-3 font-semibold text-foreground">No saved builds yet</p>
        <p className="mt-1 max-w-sm text-sm text-muted">
          Build your PC and choose Actions → Save Build to keep it here.
        </p>
        <Link href="/pc-builder" className={`${builderLink} mt-5`}>
          <Monitor className="h-4 w-4" strokeWidth={2.25} aria-hidden />
          Start a Build
        </Link>
      </div>
    );
  }

  return (
    <ul className="space-y-4">
      {builds.map((build, index) => (
        <li key={build.id} className="overflow-hidden rounded-md border border-border">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-background px-4 py-3">
            <h2 className="font-semibold text-foreground">
              PC Build #{builds.length - index}
              <span className="ml-2 text-xs font-normal text-muted">
                Saved{" "}
                {new Date(build.createdAt).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  timeZone: "Asia/Dhaka",
                })}
              </span>
            </h2>
            <p className="text-sm">
              {build.items.length} item{build.items.length === 1 ? "" : "s"} ·{" "}
              <strong className="text-primary">{formatBdt(build.total)}</strong>
            </p>
          </div>
          <ul className="divide-y divide-border text-sm">
            {build.items.map((item) => (
              <li key={`${item.component}-${item.productId}`} className="flex items-center gap-3 px-4 py-2.5">
                <span className="w-28 shrink-0 font-medium text-muted sm:w-32">{item.component}</span>
                <span className="min-w-0 flex-1 truncate text-foreground">{item.name}</span>
                <span className="shrink-0 font-semibold">{formatBdt(item.price)}</span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

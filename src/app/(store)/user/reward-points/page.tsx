import type { Metadata } from "next";
import { Suspense } from "react";
import { Gift } from "lucide-react";
import { AccountCard, AccountCardSkeleton } from "@/components/account/AccountCard";
import { getRewardPoints, requireSession } from "@/lib/api/account";

export const metadata: Metadata = { title: "Reward Points" };

export default function RewardPointsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <AccountCardSkeleton className="h-[132px]" />
          <AccountCardSkeleton className="h-48" />
        </div>
      }
    >
      <RewardPoints />
    </Suspense>
  );
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });

const formatPoints = (points: number) => `${points > 0 ? "+" : points < 0 ? "−" : ""}${Math.abs(points).toLocaleString("en-US")}`;

// Laravel: GET /api/account/reward-points (balance = sum of the ledger, entries newest first).
async function RewardPoints() {
  const { token, session } = await requireSession("/user/reward-points");
  const { balance, entries } = await getRewardPoints(token, session);
  return (
    <div className="space-y-5">
      <section className="flex items-center gap-5 overflow-hidden rounded-lg bg-gradient-to-br from-navy to-primary p-6 text-white shadow-sm">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/10 text-brand-gold">
          <Gift className="h-8 w-8" strokeWidth={1.75} aria-hidden />
        </span>
        <div>
          <h1 className="text-sm font-medium text-white/80">Your reward points</h1>
          <p className="text-3xl font-bold tracking-tight">
            {balance.toLocaleString("en-US")} <span className="text-base font-semibold text-brand-gold">pts</span>
          </p>
        </div>
      </section>

      <AccountCard title="Points History" bodyClassName={entries.length ? "" : "p-5 sm:p-6"}>
        {entries.length ? (
          <ul className="divide-y divide-border">
            {entries.map((entry) => (
              <li key={entry.id} className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium text-foreground">{entry.reason}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    <time dateTime={entry.createdAt}>{formatDate(entry.createdAt)}</time>
                  </p>
                </div>
                <p
                  className={`shrink-0 text-sm font-bold tabular-nums ${entry.points < 0 ? "text-danger" : "text-success"}`}
                >
                  {formatPoints(entry.points)} <span className="sr-only">points</span>
                  <span aria-hidden className="text-xs font-semibold">
                    pts
                  </span>
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-6 text-center text-sm text-muted">
            No reward point activity yet. Points you earn and use on orders will be listed here.
          </p>
        )}
      </AccountCard>
    </div>
  );
}

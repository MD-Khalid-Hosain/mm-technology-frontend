import type { Metadata } from "next";
import { Suspense } from "react";
import { Gift } from "lucide-react";
import { AccountCard, AccountCardSkeleton } from "@/components/account/AccountCard";
import { requireSession } from "@/lib/api/account";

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

// Laravel: points come with GET /api/auth/me; history from GET /api/account/reward-points.
async function RewardPoints() {
  const { session } = await requireSession("/user/reward-points");
  return (
    <div className="space-y-5">
      <section className="flex items-center gap-5 overflow-hidden rounded-lg bg-gradient-to-br from-navy to-primary p-6 text-white shadow-sm">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-white/10 text-brand-gold">
          <Gift className="h-8 w-8" strokeWidth={1.75} aria-hidden />
        </span>
        <div>
          <h1 className="text-sm font-medium text-white/80">Your reward points</h1>
          <p className="text-3xl font-bold tracking-tight">
            {session.rewardPoints} <span className="text-base font-semibold text-brand-gold">pts</span>
          </p>
        </div>
      </section>

      <AccountCard title="Points History">
        <p className="py-6 text-center text-sm text-muted">
          No reward point activity yet. Points you earn and use on orders will be listed here.
        </p>
      </AccountCard>
    </div>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountCard, AccountCardSkeleton } from "@/components/account/AccountCard";
import { PasswordForm } from "@/components/account/AccountForms";
import { requireSession } from "@/lib/api/account";

export const metadata: Metadata = { title: "Change Password" };

export default function PasswordPage() {
  return (
    <AccountCard title="Change Password" titleAs="h1">
      <div className="max-w-md">
        <Suspense fallback={<AccountCardSkeleton className="h-[290px] border-0 shadow-none" />}>
          <Password />
        </Suspense>
      </div>
    </AccountCard>
  );
}

async function Password() {
  await requireSession("/user/password");
  return <PasswordForm />;
}

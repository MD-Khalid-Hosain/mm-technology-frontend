import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountCard, AccountCardSkeleton } from "@/components/account/AccountCard";
import { ProfileForm } from "@/components/account/AccountForms";
import { requireSession } from "@/lib/api/account";

export const metadata: Metadata = { title: "Edit Profile" };

export default function EditProfilePage() {
  return (
    <AccountCard title="Edit Profile" titleAs="h1">
      <Suspense fallback={<AccountCardSkeleton className="h-[330px] border-0 shadow-none" />}>
        <EditProfile />
      </Suspense>
    </AccountCard>
  );
}

async function EditProfile() {
  const { session } = await requireSession("/user/profile/edit");
  return <ProfileForm customer={session.customer} />;
}

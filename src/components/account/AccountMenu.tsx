import Link from "next/link";
import { User } from "lucide-react";
import { AccountDropdown } from "@/components/account/AccountDropdown";
import { HeaderLinkText, headerIconClass, headerLinkClass } from "@/components/layout/header-link";
import { getCurrentSession } from "@/lib/api/account";

/** Header account slot: "Account · Register or Login" for guests, the customer's menu when signed in. */
export async function AccountMenu() {
  const session = await getCurrentSession();
  if (!session) {
    return <LoginLink />;
  }
  return (
    <AccountDropdown
      name={session.customer.name}
      rewardPoints={session.rewardPoints}
      unreadNotifications={session.unreadNotifications}
    />
  );
}

/** Also the Suspense fallback while the session is read (most visitors are guests). */
export function LoginLink() {
  return (
    <Link href="/login" className={headerLinkClass}>
      <User className={headerIconClass} strokeWidth={2} aria-hidden />
      <HeaderLinkText title="Account" subtitle="Register or Login" />
    </Link>
  );
}

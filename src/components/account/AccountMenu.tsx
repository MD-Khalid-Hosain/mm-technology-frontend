import Link from "next/link";
import { LogIn } from "lucide-react";
import { AccountDropdown } from "@/components/account/AccountDropdown";
import { getCurrentSession } from "@/lib/api/account";

/** Header account slot: "Login" for guests, the customer's menu when signed in. */
export async function AccountMenu({ pillClass }: { pillClass: string }) {
  const session = await getCurrentSession();
  if (!session) {
    return <LoginLink pillClass={pillClass} />;
  }
  return (
    <AccountDropdown
      pillClass={pillClass}
      name={session.customer.name}
      rewardPoints={session.rewardPoints}
      unreadNotifications={session.unreadNotifications}
    />
  );
}

/** Also the Suspense fallback while the session is read (most visitors are guests). */
export function LoginLink({ pillClass }: { pillClass: string }) {
  return (
    <Link href="/login" className={pillClass}>
      <LogIn className="h-4 w-4 shrink-0" strokeWidth={2.1} aria-hidden />
      Login
    </Link>
  );
}

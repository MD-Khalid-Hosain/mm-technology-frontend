import { initials } from "@/lib/account-nav";
import { getAdminSession } from "@/lib/api/admin-auth";
import { AdminUserDropdown } from "./AdminUserDropdown";

/** "Super Admin" from "super_admin". */
export function adminRoleLabel(role: string) {
  return role.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/** Reads the session (dynamic) and hands plain props to the client dropdown. */
export async function AdminUserMenu() {
  const admin = await getAdminSession();
  if (!admin) {
    return null;
  }
  return (
    <AdminUserDropdown
      name={admin.name}
      email={admin.email}
      role={adminRoleLabel(admin.role)}
      initials={initials(admin.name)}
    />
  );
}

export function AdminUserMenuSkeleton() {
  return (
    <div className="flex items-center gap-2.5 py-1 pl-1" aria-hidden>
      <span className="h-9 w-9 animate-pulse rounded-full bg-background motion-reduce:animate-none" />
      <span className="hidden h-8 w-28 animate-pulse rounded bg-background motion-reduce:animate-none sm:block" />
    </div>
  );
}

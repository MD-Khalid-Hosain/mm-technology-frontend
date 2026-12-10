import { LogOut } from "lucide-react";
import { adminLogout } from "@/app/admin/actions";
import { initials } from "@/lib/account-nav";
import { getAdminSession } from "@/lib/api/admin-auth";

/** "Super Admin" from "super_admin". */
function roleLabel(role: string) {
  return role.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

/** Signed-in staff member and logout, in the admin top bar. */
export async function AdminUserMenu() {
  const admin = await getAdminSession();
  if (!admin) {
    return null;
  }

  return (
    <div className="flex items-center gap-3">
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white"
        aria-hidden
      >
        {initials(admin.name)}
      </span>
      <div className="hidden min-w-0 leading-tight sm:block">
        <p className="truncate text-sm font-semibold text-foreground">{admin.name}</p>
        <p className="truncate text-xs text-muted">{roleLabel(admin.role)}</p>
      </div>
      <form action={adminLogout}>
        <button
          type="submit"
          className="ml-1 flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium text-foreground transition-colors hover:border-danger hover:text-danger"
        >
          <LogOut className="h-4 w-4" strokeWidth={2.25} aria-hidden />
          <span className="hidden sm:inline">Logout</span>
          <span className="sr-only sm:hidden">Logout</span>
        </button>
      </form>
    </div>
  );
}

export function AdminUserMenuSkeleton() {
  return (
    <div className="flex items-center gap-3" aria-hidden>
      <span className="h-9 w-9 animate-pulse rounded-full bg-background motion-reduce:animate-none" />
      <span className="hidden h-8 w-28 animate-pulse rounded bg-background motion-reduce:animate-none sm:block" />
    </div>
  );
}

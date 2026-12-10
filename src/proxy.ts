import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_LOGIN_PATH, ADMIN_SESSION_COOKIE, adminLoginHref } from "@/lib/admin-session";

/**
 * Optimistic admin guard: visitors without an admin session cookie are sent
 * to the admin login before any admin page renders. It only checks that the
 * cookie exists; pages verify the session with Laravel (requireAdmin) and
 * Laravel authorises every admin API call.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === ADMIN_LOGIN_PATH || request.cookies.has(ADMIN_SESSION_COOKIE)) {
    return NextResponse.next();
  }
  return NextResponse.redirect(new URL(adminLoginHref(pathname + search), request.url));
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};

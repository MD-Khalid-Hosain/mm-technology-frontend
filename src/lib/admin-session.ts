/*
 * Admin session settings shared by the proxy, Server Actions and pages.
 * Kept free of server-only imports so src/proxy.ts can use it.
 */

/** httpOnly cookie holding the Laravel (Sanctum) token of a staff member. Separate from the customer session. */
export const ADMIN_SESSION_COOKIE = "mm_admin_session";
/** "Keep me signed in" lasts 7 days; otherwise the session ends with the browser session. */
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 24 * 7;

export const ADMIN_HOME_PATH = "/admin";
export const ADMIN_LOGIN_PATH = "/admin/login";

/** Admin page to continue to after login: only paths inside /admin, never the login page itself. */
export function safeAdminRedirect(value: unknown): string {
  if (typeof value !== "string" || !/^\/admin(?:[/?#]|$)/.test(value)) {
    return ADMIN_HOME_PATH;
  }
  return /^\/admin\/login(?:[/?#]|$)/.test(value) ? ADMIN_HOME_PATH : value;
}

/** Login URL that returns to `path` afterwards. */
export function adminLoginHref(path: string): string {
  return path === ADMIN_HOME_PATH ? ADMIN_LOGIN_PATH : `${ADMIN_LOGIN_PATH}?next=${encodeURIComponent(path)}`;
}

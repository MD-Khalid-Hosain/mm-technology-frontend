const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value);
}

/**
 * Bangladeshi mobile number in local form (01XXXXXXXXX), or null.
 * Accepts +880 / 880 prefixes, spaces and dashes: "+880 1712-345678" → "01712345678".
 */
export function normalizeBdPhone(value: string): string | null {
  const digits = value.replace(/[\s-]/g, "").replace(/^\+?88(?=01)/, "");
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

/** Same-site path to continue to after login; anything else falls back to "/". */
export function safeRedirectPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/";
  }
  return /^\/(login|register|forgot-password)(?:[/?#]|$)/.test(value) ? "/" : value;
}

/** Laravel's default `Password::min(8)` rule, mirrored for instant feedback. */
export const PASSWORD_MIN_LENGTH = 8;

/** bcrypt only uses the first 72 bytes, so Laravel refuses longer passwords. */
export const PASSWORD_MAX_LENGTH = 72;

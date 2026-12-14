"use client";

import { Loader2 } from "lucide-react";
import { useSignedInRedirect } from "@/lib/use-signed-in-redirect";

/**
 * Shown when a page finds the visitor already signed in (e.g. the code page
 * re-rendering right after the account was created): loads `to` in full.
 */
export function SignedInRedirect({ to }: { to: string }) {
  useSignedInRedirect(to);
  return (
    <p role="status" className="mt-6 flex items-center justify-center gap-2 text-sm text-muted">
      <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />
      You&apos;re signed in. Taking you to the store…
    </p>
  );
}

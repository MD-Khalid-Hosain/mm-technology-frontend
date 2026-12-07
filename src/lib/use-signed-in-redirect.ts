"use client";

import { useEffect } from "react";

/**
 * After sign-in, load the next page in full instead of a client navigation.
 * The router can still hold pages it rendered for the guest (e.g. "/checkout"
 * redirecting to "/login") and would replay them; a full load also refreshes
 * every session-dependent part of the layout.
 */
export function useSignedInRedirect(redirectTo: string | undefined) {
  useEffect(() => {
    if (redirectTo) {
      window.location.replace(redirectTo);
    }
  }, [redirectTo]);
}

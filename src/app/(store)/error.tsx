"use client";

import { useEffect } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { Container } from "@/components/ui/Container";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Hook up an error reporting service here.
    console.error(error);
  }, [error]);

  return (
    <Container className="flex flex-col items-center py-14 text-center md:py-20">
      <TriangleAlert className="h-12 w-12 text-brand-orange-strong" strokeWidth={1.5} aria-hidden />
      <h1 className="mt-4 text-2xl font-bold text-foreground">Something went wrong</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        We couldn&apos;t load this page. Please try again in a moment.
      </p>
      <div className="mt-6 flex gap-2">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex h-10 items-center rounded bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded border border-border bg-white px-5 text-sm font-semibold text-foreground hover:border-primary hover:text-primary"
        >
          Back to Home
        </Link>
      </div>
    </Container>
  );
}

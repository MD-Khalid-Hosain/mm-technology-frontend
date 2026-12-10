import Link from "next/link";
import { SearchX } from "lucide-react";

export default function AdminNotFound() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col items-center rounded-lg border border-border bg-white px-6 py-14 text-center shadow-sm">
      <SearchX className="h-12 w-12 text-muted" strokeWidth={1.5} aria-hidden />
      <h1 className="mt-4 text-xl font-bold text-navy">Page not found</h1>
      <p className="mt-1.5 max-w-md text-sm text-muted">This admin page doesn&apos;t exist yet or has moved.</p>
      <Link
        href="/admin"
        className="mt-5 inline-flex h-10 items-center rounded-md bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-navy"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}

import Link from "next/link";
import { SearchX } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SearchForm } from "@/components/layout/SearchForm";

export default function NotFound() {
  return (
    <Container className="flex flex-col items-center py-14 text-center md:py-20">
      <SearchX className="h-12 w-12 text-muted" strokeWidth={1.5} aria-hidden />
      <h1 className="mt-4 text-2xl font-bold text-foreground">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        The page or product you are looking for may have moved or is no longer available.
      </p>
      <SearchForm className="mt-6 max-w-lg" />
      <Link
        href="/"
        className="mt-4 inline-flex h-10 items-center rounded bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90"
      >
        Back to Home
      </Link>
    </Container>
  );
}

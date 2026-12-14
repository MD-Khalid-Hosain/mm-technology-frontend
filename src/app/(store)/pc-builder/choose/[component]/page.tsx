import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Info } from "lucide-react";
import { CategoryListingSkeleton, ListingLayout } from "@/components/category/CategoryListing";
import { AddToBuildButton } from "@/components/pc-builder/AddToBuildButton";
import { BuilderIcon } from "@/components/pc-builder/BuilderIcon";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { ProductCard } from "@/components/ui/ProductCard";
import { findBuilderComponent, getBuilderGroups, getBuilderListing, parsePeerIds } from "@/lib/api/pc-builder";
import { parseListingQuery } from "@/lib/listing";
import { COMPAT_PEERS, peerParam, toBuilderProduct } from "@/lib/pc-compat";
import type { BuilderComponent } from "@/types/pc-builder";

/*
 * "Choose / Change component" page, opened from the PC Builder's Choose and
 * Change buttons: /pc-builder/choose/motherboard?with_processor=cpu3
 * The with_* params carry the chosen peer parts, so only compatible products
 * are listed; every other param is a normal listing filter.
 */

type Props = PageProps<"/pc-builder/choose/[component]">;

export async function generateStaticParams() {
  const groups = await getBuilderGroups();
  return groups.flatMap((group) => group.components.map((component) => ({ component: component.key })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const component = await findBuilderComponent((await params).component);
  if (!component) {
    return { title: "Page not found" };
  }
  return {
    title: `Choose ${component.label} – PC Builder`,
    // Build-specific, filterable copy of the category pages: keep it out of search results.
    robots: { index: false, follow: true },
  };
}

/*
 * The slot comes from the URL, so it is read inside Suspense: every Choose
 * link shares one prefetched shell (header band + skeletons) and the slot's
 * title and products stream in.
 */
export default function ChooseComponentPage({ params, searchParams }: Props) {
  return (
    <>
      <div className="border-b border-border bg-white">
        <Container className="py-3 md:py-4">
          <Suspense fallback={<ChooseHeaderSkeleton />}>
            <ChooseHeader params={params} />
          </Suspense>
        </Container>
      </div>

      <Container className="py-4 md:py-5">
        <Suspense fallback={<CategoryListingSkeleton />}>
          <ComponentListing params={params} searchParams={searchParams} />
        </Suspense>
      </Container>
    </>
  );
}

async function resolveComponent(params: Props["params"]): Promise<BuilderComponent> {
  const component = await findBuilderComponent((await params).component);
  if (!component) {
    notFound();
  }
  return component;
}

async function ChooseHeader({ params }: { params: Props["params"] }) {
  const component = await resolveComponent(params);

  return (
    <>
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "PC Builder", href: "/pc-builder" },
          { label: `Choose ${component.label}` },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border bg-background">
            <BuilderIcon name={component.icon} className="h-6 w-6 text-primary" />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl">
              Choose {component.label}
            </h1>
            <p className="text-[13px] text-muted md:text-sm">Pick a product to add it to your PC build.</p>
          </div>
        </div>
        <Link
          href={`/pc-builder#slot-${component.key}`}
          className="flex h-10 items-center gap-2 rounded-md border border-primary px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.25} aria-hidden />
          Back to PC Builder
        </Link>
      </div>
    </>
  );
}

/** Same footprint as ChooseHeader, so nothing shifts when it streams in. */
function ChooseHeaderSkeleton() {
  return (
    <div aria-hidden>
      <div className="mb-3 h-4 w-48 animate-pulse rounded bg-background motion-reduce:animate-none md:h-5" />
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 shrink-0 animate-pulse rounded-md bg-background motion-reduce:animate-none" />
        <div className="flex-1">
          <div className="h-7 w-56 max-w-full animate-pulse rounded bg-background motion-reduce:animate-none md:h-8" />
          <div className="mt-1.5 h-4 w-64 max-w-full animate-pulse rounded bg-background motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}

/** Reads the URL (runtime data) inside the page's Suspense boundary. */
async function ComponentListing({
  params: routeParams,
  searchParams,
}: {
  params: Props["params"];
  searchParams: Props["searchParams"];
}) {
  const component = await resolveComponent(routeParams);
  const params = await searchParams;
  const peerIds = parsePeerIds(component.key, params);

  // with_* params are build context, not filters.
  const filterParams = { ...params };
  for (const peer of COMPAT_PEERS[component.key] ?? []) {
    delete filterParams[peerParam(peer)];
  }
  const query = parseListingQuery(filterParams);

  const listing = await getBuilderListing(component.key, peerIds, query);
  if (!listing) {
    notFound();
  }

  const fixedParams: Record<string, string> = {};
  for (const [peer, id] of Object.entries(peerIds)) {
    fixedParams[peerParam(peer as BuilderComponent["key"])] = id;
  }

  const basePath = `/pc-builder/choose/${component.key}`;
  const dependency =
    component.dependsOn && !peerIds[component.dependsOn] ? await findBuilderComponent(component.dependsOn) : undefined;
  const labelLower = inSentence(component.label);

  const notice = listing.compatibleWith ? (
    <p className="mb-3 flex items-start gap-2 rounded-md border border-success/25 bg-success/5 px-3.5 py-2.5 text-[13px] text-success">
      <Check className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} aria-hidden />
      <span>
        Showing {labelLower} options compatible with your {listing.compatibleWith}.
      </span>
    </p>
  ) : dependency ? (
    <p className="mb-3 flex items-start gap-2 rounded-md border border-primary/20 bg-primary/5 px-3.5 py-2.5 text-[13px] text-primary">
      <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.25} aria-hidden />
      <span>
        Tip:{" "}
        <Link href={`/pc-builder/choose/${dependency.key}`} className="font-semibold underline hover:no-underline">
          choose a {inSentence(dependency.label)}
        </Link>{" "}
        first to see only compatible {labelLower} options.
      </span>
    </p>
  ) : null;

  return (
    <ListingLayout
      listing={listing}
      query={query}
      basePath={basePath}
      fixedParams={fixedParams}
      notice={notice}
      emptyTitle={`No ${labelLower} products match these filters`}
    >
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {listing.products.map((product) => (
          <li key={product.id}>
            <ProductCard
              product={product}
              variant="listing"
              action={<AddToBuildButton component={component.key} product={toBuilderProduct(product)} />}
            />
          </li>
        ))}
      </ul>
    </ListingLayout>
  );
}

/** Slot label for use mid-sentence: "Graphics Card" → "graphics card", but "RAM" and "UPS" stay. */
function inSentence(label: string) {
  return label
    .split(" ")
    .map((word) => (/^[A-Z]{2,}$/.test(word) ? word : word.toLowerCase()))
    .join(" ");
}

import Image from "next/image";
import Link from "next/link";
import { CreditCard, Info, Landmark, Mail, MessageSquare, Phone } from "lucide-react";
import { Breadcrumbs, type Crumb } from "@/components/ui/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { FaqAccordion } from "@/components/product/FaqAccordion";
import { InfoPopover } from "@/components/product/InfoPopover";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductPurchase } from "@/components/product/ProductPurchase";
import { ProductTabs, SectionLink, type ProductTab } from "@/components/product/ProductTabs";
import { RelatedProducts } from "@/components/product/RelatedProducts";
import { StockStatusLabel } from "@/components/product/StockStatusLabel";
import { RichText } from "@/components/ui/RichText";
import {
  DetailSection,
  RatingStars,
  ReviewsSummary,
  SpecificationTable,
} from "@/components/product/ProductSections";
import { getCatalogYear, getCategoryWithTrail, getRelatedProducts } from "@/lib/api/catalog";
import { categoryHref, getDiscount, productHref } from "@/lib/catalog";
import { formatBdt } from "@/lib/format";
import { fillSeoPlaceholders } from "@/lib/product-seo";
import { isRichTextEmpty } from "@/lib/rich-text";
import { EMI_MAX_MONTHS, EMI_MIN_PRICE, siteContact } from "@/lib/site";
import type { Product, StockStatus } from "@/types/product";

const chipClass = "rounded border border-border bg-background px-2 py-1";
const linkChipClass =
  "inline-flex items-center gap-1 rounded border px-2 py-1 font-medium transition-colors";
/* Hotline / email buttons under the key features. */
const contactClass =
  "inline-flex min-h-10 max-w-full items-center gap-2 rounded-md border border-border bg-white px-3 py-2 text-[13px] transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const boxLinkClass =
  "mt-1.5 inline-flex items-center gap-1 text-left text-xs font-medium text-primary hover:underline";

const stockSentence: Record<StockStatus, string> = {
  in_stock: "It is currently in stock",
  out_of_stock: "It is currently out of stock",
  pre_order: "It is currently available for pre-order",
  upcoming: "It is coming soon",
};

const schemaAvailability: Record<StockStatus, string> = {
  in_stock: "https://schema.org/InStock",
  out_of_stock: "https://schema.org/OutOfStock",
  pre_order: "https://schema.org/PreOrder",
  upcoming: "https://schema.org/PreSale",
};

/** Product detail page, rendered by app/[...slug] for a product slug. */
export async function ProductDetail({ product }: { product: Product }) {
  const [categoryInfo, related, year] = await Promise.all([
    getCategoryWithTrail(product.categorySlug),
    getRelatedProducts(product),
    getCatalogYear(),
  ]);
  const discount = getDiscount(product);
  const rating = product.rating ?? { average: 0, count: 0 };
  const images = [product.image, ...(product.gallery ?? [])];
  const emiFrom = product.price >= EMI_MIN_PRICE ? Math.ceil(product.price / EMI_MAX_MONTHS) : null;
  const category = categoryInfo?.category;
  const hasDescription = !isRichTextEmpty(product.description);
  const hasSeoContent = !isRichTextEmpty(product.seoContent);

  const crumbs: Crumb[] = [
    { label: "Home", href: "/" },
    ...(categoryInfo?.trail.map((c) => ({ label: c.name, href: categoryHref(c) })) ?? []),
    { label: product.name },
  ];

  const meta = [
    { label: "Product ID", value: product.code },
    { label: "SKU", value: product.sku },
    { label: "Brand", value: product.brand },
    { label: "Model", value: product.model },
    { label: "Warranty", value: product.warranty },
  ].filter((item): item is { label: string; value: string } => Boolean(item.value));

  const tabs: ProductTab[] = [
    ...(product.specifications?.length ? [{ id: "specification", label: "Specification" }] : []),
    ...(hasDescription ? [{ id: "description", label: "Description" }] : []),
    ...(product.faqs?.length ? [{ id: "faqs", label: "FAQs" }] : []),
    { id: "reviews", label: `Reviews (${rating.count})` },
  ];

  const suggestionHref = `${siteContact.whatsappHref}?text=${encodeURIComponent(
    `Suggestion about ${product.name}: `,
  )}`;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: images,
    sku: product.sku ?? product.code,
    brand: { "@type": "Brand", name: product.brand },
    offers: {
      "@type": "Offer",
      url: productHref(product.slug),
      priceCurrency: "BDT",
      price: product.price,
      availability: schemaAvailability[product.stockStatus],
    },
    ...(rating.count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating.average,
            reviewCount: rating.count,
          },
        }
      : {}),
  };

  return (
    <Container className="py-3 md:py-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <Breadcrumbs items={crumbs} />

      <div className="grid items-start gap-4 xl:grid-cols-[300px_minmax(0,1fr)] xl:gap-5">
        <div className="min-w-0 space-y-4 xl:col-start-2 xl:row-start-1">
          {/* Summary card: gallery + buying info */}
          <div className="grid gap-5 rounded-md border border-border bg-white p-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:p-5 lg:gap-7">
            <ProductGallery
              images={images}
              alt={product.name}
              badge={discount.amount > 0 ? `Save ${formatBdt(discount.amount)}` : undefined}
            />

            <div className="min-w-0">
              <h1 className="text-lg font-semibold leading-snug text-foreground md:text-xl">
                {product.name}
              </h1>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <RatingStars rating={rating} />
                  <SectionLink sectionId="reviews" className="text-muted hover:text-primary hover:underline">
                    {rating.count} {rating.count === 1 ? "Review" : "Reviews"}
                  </SectionLink>
                </span>
                <InfoPopover
                  label="Disclaimer"
                  icon={<Info className="h-3.5 w-3.5" aria-hidden />}
                  triggerClassName={`${linkChipClass} border-primary/30 bg-primary/5 text-primary hover:bg-primary/10`}
                >
                  Prices, specifications and images may change without notice and images are for
                  illustration. Please confirm the details with our sales team before ordering.
                </InfoPopover>
                <a
                  href={suggestionHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${linkChipClass} border-success/30 bg-success/5 text-success hover:bg-success/10`}
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden />
                  Suggestion
                  <span className="sr-only"> (opens WhatsApp)</span>
                </a>
              </div>

              <ul className="mt-3 flex flex-wrap gap-1.5 text-xs" aria-label="Product information">
                <li className={chipClass}>
                  <span className="text-muted">Stock: </span>
                  <StockStatusLabel status={product.stockStatus} />
                </li>
                {meta.map((item) => (
                  <li key={item.label} className={chipClass}>
                    <span className="text-muted">{item.label}: </span>
                    <span className="font-semibold text-foreground">{item.value}</span>
                  </li>
                ))}
              </ul>

              {product.highlights && product.highlights.length > 0 && (
                <div className="mt-4">
                  <h2 className="sr-only">Key features</h2>
                  <ul className="list-disc space-y-1 pl-5 text-[13px] text-foreground/85 marker:text-muted">
                    {product.highlights.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              )}

              <ul className="mt-4 flex flex-wrap gap-2" aria-label="Contact sales">
                <li className="max-w-full">
                  <a href={siteContact.hotlineHref} className={contactClass}>
                    <Phone className="h-4 w-4 shrink-0 fill-primary text-primary" strokeWidth={1.5} aria-hidden />
                    <span className="text-xs font-medium uppercase tracking-wide text-muted">Hotline</span>
                    <span className="font-bold text-foreground">{siteContact.hotlineLabel}</span>
                  </a>
                </li>
                <li className="max-w-full">
                  <a href={`mailto:${siteContact.email}`} className={contactClass}>
                    <Mail className="h-4 w-4 shrink-0 text-primary" strokeWidth={2} aria-hidden />
                    <span className="sr-only">Email </span>
                    <span className="break-all font-semibold text-primary">{siteContact.email}</span>
                  </a>
                </li>
              </ul>

              <div className={`mt-4 grid gap-3 ${emiFrom ? "sm:grid-cols-2" : ""}`}>
                <div className="rounded-md border border-border p-3.5">
                  <p className="text-xs font-medium text-muted">
                    {discount.amount > 0 ? "Cash Discount Price" : "Price"}
                  </p>
                  <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
                    <span className="text-2xl font-bold text-primary">{formatBdt(product.price)}</span>
                    {discount.amount > 0 && (
                      <span className="text-sm text-muted line-through">
                        <span className="sr-only">Regular price </span>
                        {formatBdt(product.originalPrice)}
                      </span>
                    )}
                  </p>
                  <InfoPopover
                    label="Available Payment Methods"
                    icon={<CreditCard className="h-3.5 w-3.5" aria-hidden />}
                    triggerClassName={boxLinkClass}
                  >
                    <p className="mb-2 font-medium text-foreground">We accept</p>
                    <Image
                      src="/images/payment-methods.webp"
                      alt="Accepted payment methods"
                      width={260}
                      height={30}
                      className="h-auto w-full"
                    />
                  </InfoPopover>
                </div>

                {emiFrom && (
                  <div className="rounded-md border border-border p-3.5">
                    <p className="text-xs font-medium text-muted">EMI Start From*</p>
                    <p className="mt-1 text-2xl font-bold text-primary">
                      {formatBdt(emiFrom)}
                      <span className="text-sm font-medium text-muted">/month</span>
                    </p>
                    <InfoPopover
                      label="View EMI Details"
                      icon={<Landmark className="h-3.5 w-3.5" aria-hidden />}
                      triggerClassName={boxLinkClass}
                      align="right"
                    >
                      *Lowest monthly amount on a {EMI_MAX_MONTHS}-month plan, before bank charges.
                      Available plans and interest depend on your bank and card. Contact our sales
                      team at {siteContact.hotlineLabel} for details.
                    </InfoPopover>
                  </div>
                )}
              </div>

              <div className="mt-4">
                <ProductPurchase
                  productId={product.id}
                  productName={product.name}
                  stockStatus={product.stockStatus}
                />
              </div>
            </div>
          </div>

          {/* Details card: sticky tabs + sections */}
          <div className="rounded-md border border-border bg-white">
            <ProductTabs tabs={tabs} />

            {product.specifications && product.specifications.length > 0 && (
              <DetailSection id="specification" title="Specifications">
                <SpecificationTable groups={product.specifications} />
              </DetailSection>
            )}

            {hasDescription && (
              <DetailSection id="description" title="Description">
                <RichText html={product.description ?? ""} />
              </DetailSection>
            )}

            {product.faqs && product.faqs.length > 0 && (
              <DetailSection id="faqs" title="FAQs">
                <FaqAccordion faqs={product.faqs} />
              </DetailSection>
            )}

            <DetailSection
              id="reviews"
              title="Reviews"
              action={<span className="text-xs text-muted">Log in to write a review.</span>}
            >
              <ReviewsSummary rating={rating} />
            </DetailSection>
          </div>

          {hasSeoContent ? (
            <section aria-label="About this product's price" className="rounded-md border border-border bg-white p-4 md:p-5">
              <RichText
                html={product.seoContent ?? ""}
                variant="compact"
                transform={(html) =>
                  fillSeoPlaceholders(html, {
                    name: product.name,
                    brand: product.brand,
                    price: product.price,
                    originalPrice: product.originalPrice,
                    warranty: product.warranty,
                    stockStatus: product.stockStatus,
                    year,
                  })
                }
              />
            </section>
          ) : (
          <section
            aria-labelledby="price-note-title"
            className="rounded-md border border-border bg-white p-4 md:p-5"
          >
            <h2 id="price-note-title" className="text-sm font-bold text-foreground md:text-base">
              What is the {product.name} Price in Bangladesh {year}?
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-foreground/85">
              The latest price of the {product.name} in Bangladesh is {formatBdt(product.price)}
              {discount.amount > 0 && `, down from the regular price of ${formatBdt(product.originalPrice)}`}
              . It is made by {product.brand}
              {product.warranty && ` and comes with ${product.warranty} warranty`}.{" "}
              {stockSentence[product.stockStatus]} at MM Technology. You can order online or visit
              our store; prices may change, so check this page for the latest update.
              {category && (
                <>
                  {" "}
                  Browse more{" "}
                  <Link href={categoryHref(category)} className="font-medium text-primary hover:underline">
                    {category.name}
                  </Link>{" "}
                  at MM Technology.
                </>
              )}
            </p>
          </section>
          )}
        </div>

        <RelatedProducts products={related} className="xl:col-start-1 xl:row-start-1" />
      </div>
    </Container>
  );
}

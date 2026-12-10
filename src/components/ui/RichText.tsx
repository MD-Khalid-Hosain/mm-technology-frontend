import { sanitizeRichText } from "@/lib/rich-text";

/**
 * Admin-written rich text on the store (server component: the HTML is cleaned
 * on the server). `transform` runs on the cleaned HTML, e.g. to fill placeholders.
 */
export function RichText({
  html,
  variant = "body",
  transform,
  className = "",
}: {
  html: string;
  /** body: product description; compact: smaller text such as the price block. */
  variant?: "body" | "compact";
  transform?: (cleanHtml: string) => string;
  className?: string;
}) {
  const clean = sanitizeRichText(html);
  return (
    <div
      className={`rich-text rich-text-${variant} ${className}`}
      dangerouslySetInnerHTML={{ __html: transform ? transform(clean) : clean }}
    />
  );
}

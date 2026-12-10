import sanitizeHtml from "sanitize-html";

/*
 * Server-side cleaning for rich text written in the admin editor (product
 * description, price & SEO text). Only the formatting the editor can produce
 * survives; scripts, styles, event handlers and unknown tags are removed.
 * Laravel cleans the same allowlist on save (HTMLPurifier); this second pass
 * protects the store if the API ever sends anything else.
 * Import from server code only: sanitize-html is not meant for the browser bundle.
 */

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ["p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "ul", "ol", "li", "blockquote", "hr", "a"],
  allowedAttributes: { a: ["href", "target", "rel"] },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowProtocolRelative: false,
  transformTags: {
    b: "strong",
    i: "em",
    // Pasted content: keep its structure instead of running blocks together.
    h1: "h2",
    h5: "h4",
    h6: "h4",
    div: "p",
    // Off-site links open in a new tab without passing on the opener; store links stay in the tab.
    a: (tagName, attribs) => {
      const href = (attribs.href ?? "").trim();
      const clean: Record<string, string> = { href };
      if (/^https?:\/\//i.test(href)) {
        clean.target = "_blank";
        clean.rel = "noopener noreferrer nofollow";
      }
      return { tagName, attribs: clean };
    },
  },
};

export function sanitizeRichText(html: string | undefined | null): string {
  if (!html) return "";
  // Links whose address was refused (javascript:, //host…) are left as <a> with no
  // attributes: keep their words, drop the link.
  return sanitizeHtml(html, OPTIONS)
    .replace(/<a>([\s\S]*?)<\/a>/g, "$1")
    // Empty paragraphs (Enter pressed twice, editor leftovers) would only add gaps.
    .replace(/<p>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/g, "")
    .trim();
}

/** True when the HTML has no visible text (e.g. an emptied editor's "<p></p>"). */
export function isRichTextEmpty(html: string | undefined | null): boolean {
  return !html || sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }).replace(/&nbsp;|\s/g, "") === "";
}

import { BRAND_LOGO_HEIGHT, BRAND_LOGO_SRC, BRAND_LOGO_WIDTH, siteContact } from "@/lib/site";
import { formatBdt } from "@/lib/format";

/** One line of an exported build quotation. */
/** `image` is used by the PDF sheet; the PNG export draws text only. */
export type SummaryRow = { component: string; product: string; image: string; price: number };

export const QUOTE_TITLE = "PC Build Quotation";
export const QUOTE_NOTE = "Prices are subject to change without notice. Please confirm availability before ordering.";

export function quoteDate(date = new Date()) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export function quoteFileName(extension: string, date = new Date()) {
  // Local calendar date (toISOString would give the UTC date, a day off in Bangladesh after 6 pm).
  const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
  return `mm-technology-pc-build-${day}.${extension}`;
}

const NAVY = "#092B50";
const PRIMARY = "#0756A4";
const TEXT = "#0f172a";
const MUTED = "#64748b";
const BORDER = "#e2e8f0";
const STRIPE = "#F4F7FB";

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

/** Wraps `text` to at most `maxLines` lines of `maxWidth`, ending with "…" if cut. */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) {
    lines.push(line);
  }
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    kept[maxLines - 1] = `${last.trimEnd()}…`;
    return kept;
  }
  return lines;
}

/** Draws the build as a quotation image and downloads it as PNG. */
export async function downloadBuildImage(rows: SummaryRow[], total: number) {
  const scale = 2;
  const width = 1000;
  const pad = 48;
  const rowLine = 22;
  const font = getComputedStyle(document.body).fontFamily || "Arial, sans-serif";

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas is not supported");
  }

  // Measure wrapped product names first to size the canvas.
  const productX = pad + 200;
  const priceRight = width - pad - 16;
  const productWidth = priceRight - 140 - productX;
  ctx.font = `500 16px ${font}`;
  const wrapped = rows.map((row) => wrap(ctx, row.product, productWidth, 2));
  const rowHeights = wrapped.map((lines) => Math.max(52, lines.length * rowLine + 28));
  const tableTop = 168;
  const headerHeight = 46;
  const height = tableTop + headerHeight + rowHeights.reduce((a, b) => a + b, 0) + 64 + 96;

  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.scale(scale, scale);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = "middle";

  // Header: logo, title, date
  const logo = await loadImage(BRAND_LOGO_SRC).catch(() => null);
  if (logo) {
    const logoHeight = 56;
    ctx.drawImage(logo, pad, 40, (logoHeight * BRAND_LOGO_WIDTH) / BRAND_LOGO_HEIGHT, logoHeight);
  }
  ctx.textAlign = "right";
  ctx.fillStyle = NAVY;
  ctx.font = `700 26px ${font}`;
  ctx.fillText(QUOTE_TITLE, width - pad, 58);
  ctx.fillStyle = MUTED;
  ctx.font = `400 15px ${font}`;
  ctx.fillText(quoteDate(), width - pad, 88);
  ctx.fillStyle = BORDER;
  ctx.fillRect(pad, 128, width - pad * 2, 1);

  // Table header
  let y = tableTop;
  ctx.fillStyle = NAVY;
  ctx.fillRect(pad, y, width - pad * 2, headerHeight);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 15px ${font}`;
  ctx.textAlign = "left";
  ctx.fillText("Component", pad + 16, y + headerHeight / 2);
  ctx.fillText("Product", productX, y + headerHeight / 2);
  ctx.textAlign = "right";
  ctx.fillText("Price", priceRight, y + headerHeight / 2);
  y += headerHeight;

  // Rows
  rows.forEach((row, index) => {
    const rowHeight = rowHeights[index];
    if (index % 2 === 1) {
      ctx.fillStyle = STRIPE;
      ctx.fillRect(pad, y, width - pad * 2, rowHeight);
    }
    const middle = y + rowHeight / 2;
    ctx.textAlign = "left";
    ctx.fillStyle = TEXT;
    ctx.font = `700 15px ${font}`;
    ctx.fillText(row.component, pad + 16, middle);
    ctx.font = `500 16px ${font}`;
    const lines = wrapped[index];
    lines.forEach((line, lineIndex) => {
      ctx.fillText(line, productX, middle + (lineIndex - (lines.length - 1) / 2) * rowLine);
    });
    ctx.textAlign = "right";
    ctx.font = `600 16px ${font}`;
    ctx.fillText(formatBdt(row.price), priceRight, middle);
    y += rowHeight;
    ctx.fillStyle = BORDER;
    ctx.fillRect(pad, y - 1, width - pad * 2, 1);
  });

  // Total
  ctx.fillStyle = "#e6eef7";
  ctx.fillRect(pad, y, width - pad * 2, 64);
  ctx.textAlign = "left";
  ctx.fillStyle = NAVY;
  ctx.font = `700 18px ${font}`;
  ctx.fillText(`Total (${rows.length} item${rows.length === 1 ? "" : "s"})`, pad + 16, y + 32);
  ctx.textAlign = "right";
  ctx.fillStyle = PRIMARY;
  ctx.font = `700 24px ${font}`;
  ctx.fillText(formatBdt(total), priceRight, y + 32);
  y += 64;

  // Footer
  ctx.textAlign = "left";
  ctx.fillStyle = MUTED;
  ctx.font = `400 13px ${font}`;
  ctx.fillText(QUOTE_NOTE, pad, y + 36);
  ctx.fillText(`Hotline: ${siteContact.hotlineLabel}  ·  Email: ${siteContact.email}`, pad, y + 60);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) {
    throw new Error("Could not create the image");
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = quoteFileName("png");
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

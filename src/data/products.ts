import type { Product, ProductSection, StockStatus } from "@/types/product";
import { categoryTree } from "@/data/categories";
import { pcParts } from "@/data/pcParts";
import { findCategoryTrail } from "@/lib/catalog";
import { FIRST_PRODUCT_NUMBER, generateSku, productCode } from "@/lib/product-codes";
import { escapeHtml } from "@/lib/product-seo";

/* Mock products. Replace with the Laravel API via `@/lib/api/catalog`. */
const featuredProducts: Product[] = [
  {
    id: "p1",
    slug: "asus-vivobook-15",
    name: "ASUS Vivobook 15 X1504VA-NJ352W Core i5 13th Gen 15.6″ FHD Laptop",
    brand: "ASUS",
    categorySlug: "business-laptop",
    price: 71990,
    originalPrice: 78990,
    image: "/images/placeholder-laptop.svg",
    stockStatus: "in_stock",
    highlights: [
      "Intel Core i5-1335U 10-Core Processor",
      "8GB DDR4 RAM, 512GB NVMe SSD",
      "15.6″ FHD (1920×1080) Display",
      "Windows 11 Home",
    ],
    attributes: { processor: "Intel Core i5", memory: "8GB", storage: "512GB" },
    model: "Vivobook 15 X1504VA",
    warranty: "2 Years",
    promoLabel: "Free Delivery",
    specifications: [
      {
        title: "Processor",
        rows: [
          { label: "Processor Model", value: "Intel Core i5-1335U" },
          { label: "Cores / Threads", value: "10 Cores (2P + 8E) / 12 Threads" },
        ],
      },
      {
        title: "Display",
        rows: [
          { label: "Screen Size", value: "15.6 inch" },
          { label: "Resolution", value: "1920 × 1080 (Full HD)" },
        ],
      },
      {
        title: "Memory & Storage",
        rows: [
          { label: "RAM", value: "8GB DDR4" },
          { label: "Storage", value: "512GB M.2 NVMe PCIe SSD" },
        ],
      },
      {
        title: "Graphics",
        rows: [{ label: "Graphics", value: "Intel Integrated Graphics" }],
      },
      {
        title: "Software",
        rows: [{ label: "Operating System", value: "Windows 11 Home" }],
      },
      {
        title: "Warranty Information",
        rows: [{ label: "Warranty", value: "2 Years" }],
      },
    ],
    description:
      "<h3>ASUS Vivobook 15 X1504VA for everyday work and study</h3>" +
      "<p>The ASUS Vivobook 15 pairs a 13th Gen Intel Core i5 processor with fast NVMe storage, so it boots quickly and stays responsive for office work, online classes, browsing and media.</p>" +
      "<p>Its 15.6 inch Full HD display gives you room for side-by-side documents, and Windows 11 Home comes pre-installed so it is ready to use out of the box.</p>",
    faqs: [
      {
        question: "Can I upgrade the RAM on the ASUS Vivobook 15 X1504VA?",
        answer: "Upgrade options depend on the exact configuration. Contact our sales team before buying and we will confirm what can be upgraded on this unit.",
      },
      {
        question: "Does this laptop come with Windows pre-installed?",
        answer: "Yes. It ships with Windows 11 Home.",
      },
    ],
  },
  {
    id: "p2",
    slug: "tp-link-archer-ax73",
    name: "TP-Link Archer AX73 AX5400 Dual-Band Gigabit Wi-Fi 6 Router",
    brand: "TP-Link",
    categorySlug: "router",
    price: 8990,
    originalPrice: 11500,
    // Search listing title; placeholders work here too (description left to the default).
    metaTitle: "TP-Link Archer AX73 Wi-Fi 6 Router Price in Bangladesh {year}",
    // Custom "Price in Bangladesh" text; {placeholders} are filled in on the product page.
    seoContent:
      "<h2>TP-Link Archer AX73 Price in Bangladesh {year}</h2>" +
      "<p>The <strong>{name}</strong> costs <strong>{price}</strong> at MM Technology (regular price {regular_price}). It is currently {stock}.</p>" +
      "<ul><li>Wi-Fi 6 with speeds up to 5400 Mbps</li><li>Covers a 3–4 bedroom flat</li><li>Free delivery inside Dhaka</li></ul>" +
      '<p>Need help choosing? Compare more <a href="/networking/router">routers</a>.</p>',
    image: "/images/placeholder-router.svg",
    stockStatus: "in_stock",
    highlights: ["AX5400 Dual-Band Wi-Fi 6", "6 High-Gain Antennas", "Gigabit WAN / LAN Ports"],
  },
  {
    id: "p3",
    slug: "gigabyte-b760m",
    name: "Gigabyte B760M DS3H DDR5 Intel 12th/13th/14th Gen Micro ATX Motherboard",
    brand: "Gigabyte",
    categorySlug: "motherboard",
    price: 15400,
    originalPrice: 16500,
    image: "/images/placeholder-motherboard.svg",
    attributes: { chipset: "Intel B760", socket: "LGA1700", memory_type: "DDR5" },
    stockStatus: "in_stock",
    highlights: ["Intel B760 Chipset, LGA1700", "4× DDR5 DIMM Slots", "2× M.2 PCIe 4.0 Slots"],
  },
  {
    id: "p4",
    slug: "corsair-vengeance-16gb",
    name: "Corsair Vengeance LPX 16GB DDR4 3200MHz Desktop RAM",
    brand: "Corsair",
    categorySlug: "ram",
    price: 4990,
    originalPrice: 5600,
    image: "/images/placeholder-ram.svg",
    stockStatus: "pre_order",
    highlights: ["16GB DDR4 3200MHz", "CL16 Latency", "Low-Profile Heat Spreader"],
    attributes: { memory: "16GB", memory_type: "DDR4" },
  },
  {
    id: "p5",
    slug: "wd-blue-sn580",
    name: "Western Digital Blue SN580 1TB NVMe M.2 Internal SSD",
    brand: "Western Digital",
    categorySlug: "ssd",
    price: 8700,
    originalPrice: 9500,
    image: "/images/placeholder-ssd.svg",
    stockStatus: "in_stock",
    highlights: ["1TB NVMe PCIe 4.0", "Up to 4150 MB/s Read", "M.2 2280 Form Factor"],
    attributes: { storage: "1TB" },
  },
  {
    id: "p6",
    slug: "msi-mag-a650bn",
    name: "MSI MAG A650BN 650W 80 Plus Bronze Power Supply",
    brand: "MSI",
    categorySlug: "power-supply",
    price: 6200,
    originalPrice: 7000,
    image: "/images/placeholder-psu.svg",
    stockStatus: "out_of_stock",
    highlights: ["650W, 80 Plus Bronze", "120mm Silent Fan", "Flat Black Cables"],
  },
];

/* ---- Generated gaming PC builds (demonstrates filters & pagination) ---- */

const platforms = [
  { model: "Intel Core i3", cpu: "Intel Core i3 12100F", cpuFull: "Intel Core i3-12100F 4-Core Processor", board: "MSI PRO H610M-E", brand: "MSI", ram: "DDR4", price: 20500 },
  { model: "Intel Core i5", cpu: "Intel Core i5 14400F", cpuFull: "Intel Core i5-14400F 10-Core Processor", board: "MSI PRO B760M-E", brand: "MSI", ram: "DDR5", price: 34500 },
  { model: "Intel Core i7", cpu: "Intel Core i7 14700K", cpuFull: "Intel Core i7-14700K 20-Core Processor", board: "Gigabyte Z790 EAGLE AX", brand: "Gigabyte", ram: "DDR5", price: 68000 },
  { model: "Intel Core Ultra 7", cpu: "Intel Core Ultra 7 265K", cpuFull: "Intel Core Ultra 7 265K 20-Core Processor", board: "ASUS PRIME Z890-P WIFI", brand: "ASUS", ram: "DDR5", price: 75000 },
  { model: "AMD Ryzen 5", cpu: "AMD Ryzen 5 5600", cpuFull: "AMD Ryzen 5 5600 6-Core Processor", board: "Gigabyte B550M K", brand: "Gigabyte", ram: "DDR4", price: 26000 },
  { model: "AMD Ryzen 5", cpu: "AMD Ryzen 5 7600", cpuFull: "AMD Ryzen 5 7600 6-Core AM5 Processor", board: "MSI B650M GAMING PLUS WIFI", brand: "MSI", ram: "DDR5", price: 45000 },
  { model: "AMD Ryzen 7", cpu: "AMD Ryzen 7 7800X3D", cpuFull: "AMD Ryzen 7 7800X3D 8-Core AM5 Processor", board: "ASUS TUF GAMING B650-PLUS WIFI", brand: "ASUS", ram: "DDR5", price: 78000 },
  { model: "AMD Ryzen 9", cpu: "AMD Ryzen 9 9900X", cpuFull: "AMD Ryzen 9 9900X 12-Core AM5 Processor", board: "MSI MAG X870 TOMAHAWK WIFI", brand: "MSI", ram: "DDR5", price: 94000 },
] as const;

const graphicsCards = [
  { chipset: "NVIDIA", name: "RTX 3050 6GB", full: "NVIDIA GeForce RTX 3050 6GB GDDR6", price: 25000 },
  { chipset: "NVIDIA", name: "RTX 4060 8GB", full: "NVIDIA GeForce RTX 4060 8GB GDDR6", price: 38000 },
  { chipset: "NVIDIA", name: "RTX 5060 8GB", full: "NVIDIA GeForce RTX 5060 8GB GDDR7", price: 42000 },
  { chipset: "NVIDIA", name: "RTX 5070 12GB", full: "NVIDIA GeForce RTX 5070 12GB GDDR7", price: 75000 },
  { chipset: "AMD Radeon", name: "RX 7600 8GB", full: "AMD Radeon RX 7600 8GB GDDR6", price: 34000 },
  { chipset: "Intel Arc", name: "Arc B580 12GB", full: "Intel Arc B580 12GB GDDR6", price: 36000 },
] as const;

const memoryOptions = [
  { size: "16GB", price: 5500 },
  { size: "32GB", price: 11000 },
  { size: "8GB", price: 2800 },
] as const;

const storageOptions = [
  { size: "512GB", price: 4500 },
  { size: "1TB", price: 7500 },
  { size: "2TB", price: 14000 },
] as const;

const stockCycle: StockStatus[] = [
  "in_stock",
  "in_stock",
  "in_stock",
  "pre_order",
  "in_stock",
  "out_of_stock",
  "in_stock",
  "upcoming",
];

const CASE_AND_PSU = 12000;

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const gamingDesktops: Product[] = Array.from({ length: 24 }, (_, i): Product => {
  const platform = platforms[i % platforms.length];
  const gpu = graphicsCards[(i * 5 + 2) % graphicsCards.length];
  const memory = memoryOptions[(i + Math.floor(i / 8)) % 3];
  const storage = storageOptions[(i * 7) % 3];
  const name = `${platform.cpu} ${platform.board} ${memory.size} RAM ${storage.size} SSD ${gpu.name} Gaming PC`;
  const price = platform.price + gpu.price + memory.price + storage.price + CASE_AND_PSU;
  const originalPrice = i % 5 === 4 ? price : Math.round((price * 1.06) / 100) * 100;

  return {
    id: `pc${i + 1}`,
    slug: slugify(name),
    name,
    brand: platform.brand,
    categorySlug: "gaming-desktop",
    price,
    originalPrice,
    image: "/images/placeholder-desktop.svg",
    stockStatus: stockCycle[i % stockCycle.length],
    highlights: [
      platform.cpuFull,
      `${gpu.full} Graphics Card`,
      `${memory.size} ${platform.ram} RAM`,
      `${storage.size} NVMe M.2 SSD`,
    ],
    attributes: {
      processor: platform.model,
      graphics: gpu.chipset,
      memory: memory.size,
      storage: storage.size,
    },
    warranty: "3 Years",
    ...(i % 4 === 0 ? { promoLabel: "Free Delivery" } : i % 4 === 2 ? { promoLabel: "EMI Available" } : {}),
    specifications: [
      {
        title: "Processor",
        rows: [
          { label: "Processor", value: platform.cpuFull },
          { label: "Motherboard", value: platform.board },
        ],
      },
      {
        title: "Memory & Storage",
        rows: [
          { label: "RAM", value: `${memory.size} ${platform.ram}` },
          { label: "Storage", value: `${storage.size} NVMe M.2 SSD` },
        ],
      },
      {
        title: "Graphics",
        rows: [
          { label: "Graphics Card", value: gpu.full },
          { label: "Chipset", value: gpu.chipset },
        ],
      },
      {
        title: "Warranty Information",
        rows: [{ label: "Warranty", value: "3 Years\nComponent warranty follows each manufacturer's policy" }],
      },
    ],
    description:
      `<h3>${escapeHtml(name)}</h3>` +
      `<p>This build combines the ${escapeHtml(platform.cpuFull)} with an ${escapeHtml(gpu.full)} graphics card, ${memory.size} of ${platform.ram} memory and a ${storage.size} NVMe SSD on the ${escapeHtml(platform.board)} motherboard.</p>` +
      "<p>Every MM Technology gaming PC is assembled, cable-managed and stress-tested by our technicians before delivery, so it is <strong>ready to play</strong> as soon as you plug it in.</p>",
    faqs: [
      {
        question: "Can I change parts in this build?",
        answer: "Yes. Contact our sales team or use the PC Builder to swap the graphics card, memory, storage or case before you order.",
      },
      {
        question: "Is Windows installed on this PC?",
        answer: "Windows is not included in the listed price. Our team can install a licensed copy on request.",
      },
    ],
  };
});

/** Fills page details the mock entries leave out (Product ID, SKU, rating, basic specs). */
function withPageDefaults(product: Product, index: number): Product {
  const number = FIRST_PRODUCT_NUMBER + index;
  const topCategorySlug = findCategoryTrail(categoryTree, product.categorySlug)?.[0]?.slug ?? product.categorySlug;
  return {
    ...product,
    code: productCode(number),
    sku: product.sku ?? generateSku({ topCategorySlug, brand: product.brand, number }),
    rating: product.rating ?? { average: 0, count: 0 },
    specifications: product.specifications ?? [
      {
        title: "General",
        rows: [
          { label: "Brand", value: product.brand },
          ...(product.highlights?.length
            ? [{ label: "Key Features", value: product.highlights.join("\n") }]
            : []),
          ...(product.warranty ? [{ label: "Warranty", value: product.warranty }] : []),
        ],
      },
    ],
  };
}

export const products: Product[] = [...featuredProducts, ...gamingDesktops, ...pcParts].map(withPageDefaults);

/** Product ids shown in each home page section, in display order. */
export const sectionProductIds: Record<ProductSection, string[]> = {
  flash: ["p1", "p2", "p3", "p4", "p5", "p6"],
  featured: ["p2", "p1", "p5", "p3", "p6", "p4"],
  latest: ["p5", "p4", "p6", "p1", "p2", "p3"],
  "best-selling": ["p3", "p6", "p2", "p4", "p1", "p5"],
};

/** Flash sale end (Asia/Dhaka). Will come from the API. */
export const flashSaleEndsAt = "2026-12-31T23:59:59+06:00";

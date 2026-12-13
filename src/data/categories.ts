import type { Category, FeaturedCategory } from "@/types/category";

/*
 * Mock catalogue. This is the single source for the desktop mega menu,
 * the mobile category drawer, category pages and featured tiles.
 * Replace with the Laravel category tree via `@/lib/api/catalog`.
 */

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Tree as authored; `path` is added by `withPaths`. */
type CategoryNode = Omit<Category, "path" | "children"> & { children?: CategoryNode[] };

/**
 * Brand/series leaves get a type suffix so slugs stay unique site-wide and
 * read well in URLs: "SAMSUNG" under Tablet PC → "samsung-tablet".
 */
function brands(suffix: string, names: string[]): CategoryNode[] {
  return names.map((name) => {
    const base = slugify(name);
    const slug = base.includes(suffix) ? base : `${base}-${suffix}`;
    return { id: slug, slug, name };
  });
}

function node(name: string, children?: CategoryNode[]): CategoryNode {
  const slug = slugify(name);
  return children ? { id: slug, slug, name, children } : { id: slug, slug, name };
}

function leaves(names: string[]): CategoryNode[] {
  return names.map((name) => node(name));
}

function withPaths(nodes: CategoryNode[], parentPath = ""): Category[] {
  return nodes.map(({ children, ...rest }) => {
    const path = parentPath ? `${parentPath}/${rest.slug}` : rest.slug;
    return children
      ? { ...rest, path, children: withPaths(children, path) }
      : { ...rest, path };
  });
}

const authoredTree: CategoryNode[] = [
  node(
    "Laptop",
    leaves([
      "All Laptops",
      "Gaming Laptop",
      "Business Laptop",
      "Student Laptop",
      "MacBook",
      "Laptop Accessories",
    ]),
  ),
  node("Desktop", leaves(["Brand PC", "All-in-One", "Mini PC", "Gaming Desktop"])),
  node(
    "Components",
    leaves([
      "Processor",
      "Motherboard",
      "Graphics Card",
      "RAM",
      "SSD",
      "Power Supply",
      "CPU Cooler",
      "Casing",
      "Case Fan",
    ]),
  ),
  node("Accessories", [
    { ...node("Headphone"), children: brands("headphone", ["Fantech", "Havit", "Redragon", "Edifier", "JBL"]) },
    { ...node("Mouse"), children: brands("mouse", ["Logitech", "A4Tech", "Fantech", "Rapoo", "Havit"]) },
    { ...node("Keyboard"), children: brands("keyboard", ["Logitech", "A4Tech", "Fantech", "Redragon", "Rapoo"]) },
    { ...node("WebCam"), children: brands("webcam", ["Logitech", "A4Tech", "Rapoo", "Havit"]) },
    { ...node("Microphone"), children: brands("microphone", ["Fifine", "Boya", "Maono", "HyperX"]) },
    { ...node("Mouse Pad"), children: brands("mouse-pad", ["Fantech", "Redragon", "SteelSeries"]) },
    { ...node("Gamepad"), children: brands("gamepad", ["Fantech", "Xbox", "PlayStation"]) },
    { ...node("Pen Drive"), children: brands("pen-drive", ["SanDisk", "Transcend", "Kingston", "Apacer"]) },
    { ...node("Memory Card"), children: brands("memory-card", ["SanDisk", "Transcend", "Kingston"]) },
    { ...node("Power Bank"), children: brands("power-bank", ["Xiaomi", "Baseus", "Anker"]) },
    node("Thermal Paste"),
    node("Capture Card"),
    node("Power Strip"),
    node("Presenter"),
    node("Hubs & Docks"),
    node("Drive & Enclosures"),
    node("Wrist Pad"),
    node("Keycaps"),
    node("Cable", [
      { ...node("HDMI Cable"), children: brands("hdmi-cable", ["Ugreen", "Orico", "Vention", "Baseus"]) },
      { ...node("USB Cable"), children: brands("usb-cable", ["Ugreen", "Orico", "Baseus"]) },
      ...leaves([
        "Type-C Cable",
        "Audio Cable",
        "VGA Cable",
        "DP Cable",
        "Printer Cable",
        "Lightning Cable",
        "Cable Management",
        "LAN Cable",
        "HDD SATA Cable",
        "Serial Cable",
        "Power Cable",
        "Micro USB Cable",
        "PCIe Cable",
        "DIN Cable",
      ]),
    ]),
    node("Converter", leaves(["HDMI Converter", "USB Converter", "Type-C Converter", "VGA Converter"])),
    node("Accessories Combo"),
    node("Bluetooth Receiver"),
    node("RGB Strip & Controller"),
    node("VGA Holder & Mounts"),
    node("Mouse Bungee"),
    node("Console Converter"),
    node("Card Reader"),
  ]),
  node("Phone & Tab", [
    node("Mobile Phone"),
    {
      ...node("Tablet PC"),
      children: brands("tablet", [
        "Teclast",
        "Apple Tablet",
        "Amazon",
        "Realme",
        "Infinix",
        "Honor",
        "SAMSUNG",
        "Lenovo",
        "Huawei",
        "Walton",
        "Xiaomi",
        "ZTE",
        "OnePlus",
        "Chuwi",
        "Tecno",
      ]),
    },
    {
      ...node("Graphics Tablet"),
      children: brands("graphics-tablet", [
        "XP-Pen",
        "VEIKK",
        "Wacom",
        "Huion",
        "Graphics Tablet Accessories",
      ]),
    },
    node("Adapter & Charger"),
    node("Mobile Phone Accessories"),
  ]),
  node(
    "Monitor",
    leaves(["Gaming Monitor", "IPS Monitor", "Curved Monitor", "4K Monitor"]),
  ),
  node("Networking", leaves(["Router"])),
  node("Office Equipments", leaves(["Printer"])),
  node("Gadgets", leaves(["Smart Watch"])),
  node("Cameras"),
  node("TV & Sound"),
  node("Power", leaves(["UPS"])),
  node("Security"),
  node(
    "Gaming",
    leaves(["Gaming Console", "Gaming Chair", "Controller", "Gaming Mouse"]),
  ),
  node("Appliance"),
  node("Software"),
  node("Servers"),
];

export const categoryTree: Category[] = withPaths(authoredTree);

/** Paths are resolved from the tree in `getFeaturedCategories`. */
export const featuredCategories: Omit<FeaturedCategory, "path">[] = [
  { slug: "laptop", name: "Laptop", icon: "laptop" },
  { slug: "desktop", name: "Desktop", icon: "desktop" },
  { slug: "processor", name: "Processor", icon: "cpu" },
  { slug: "motherboard", name: "Motherboard", icon: "circuit-board" },
  { slug: "graphics-card", name: "Graphics Card", icon: "gpu" },
  { slug: "ram", name: "RAM", icon: "memory-stick" },
  { slug: "ssd", name: "SSD", icon: "hard-drive" },
  { slug: "monitor", name: "Monitor", icon: "monitor" },
  { slug: "casing", name: "Casing", icon: "pc-case" },
  { slug: "keyboard", name: "Keyboard", icon: "keyboard" },
  { slug: "mouse", name: "Mouse", icon: "mouse" },
  { slug: "headphone", name: "Headphone", icon: "headphones" },
  { slug: "router", name: "Router", icon: "router" },
  { slug: "printer", name: "Printer", icon: "printer" },
  { slug: "ups", name: "UPS", icon: "battery-charging" },
  { slug: "smart-watch", name: "Smart Watch", icon: "watch" },
];

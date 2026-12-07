import type { Product, StockStatus } from "@/types/product";

/*
 * Mock PC parts for the PC Builder and component categories. `attributes`
 * carry compatibility facts (socket, memoryType, memorySupport) that the
 * builder reads; Laravel should expose the same as product attributes.
 */

type PartInput = {
  name: string;
  brand: string;
  category: string;
  price: number;
  image: string;
  highlights: string[];
  attributes?: Record<string, string>;
  /** Fraction above `price` for the regular price; 0 = no discount. */
  discount?: number;
  stock?: StockStatus;
  warranty?: string;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parts(prefix: string, inputs: PartInput[]): Product[] {
  return inputs.map((input, index) => {
    const discount = input.discount ?? 0.05;
    return {
      id: `${prefix}${index + 1}`,
      slug: slugify(input.name),
      name: input.name,
      brand: input.brand,
      categorySlug: input.category,
      price: input.price,
      originalPrice: discount ? Math.round((input.price * (1 + discount)) / 50) * 50 : input.price,
      image: `/images/placeholder-${input.image}.svg`,
      stockStatus: input.stock ?? "in_stock",
      highlights: input.highlights,
      attributes: input.attributes,
      warranty: input.warranty,
    };
  });
}

const INTEL_12_14 = { socket: "LGA1700", memory_support: "DDR4/DDR5" };

const processors = parts("cpu", [
  { name: "Intel Core i3-12100F 12th Gen Processor", brand: "Intel", category: "processor", price: 10500, image: "cpu", highlights: ["4 Cores, 8 Threads", "Up to 4.30 GHz", "LGA1700 socket"], attributes: { cores: "4", threads: "8", processor: "Intel Core i3", ...INTEL_12_14 }, warranty: "3 Years" },
  { name: "Intel Core i5-12400F 12th Gen Processor", brand: "Intel", category: "processor", price: 14500, image: "cpu", highlights: ["6 Cores, 12 Threads", "Up to 4.40 GHz", "LGA1700 socket"], attributes: { cores: "6", threads: "12", processor: "Intel Core i5", ...INTEL_12_14 }, warranty: "3 Years" },
  { name: "Intel Core i5-14400F 14th Gen Processor", brand: "Intel", category: "processor", price: 22500, image: "cpu", highlights: ["10 Cores, 16 Threads", "Up to 4.70 GHz", "LGA1700 socket"], attributes: { cores: "10", threads: "16", processor: "Intel Core i5", ...INTEL_12_14 }, warranty: "3 Years" },
  { name: "Intel Core i7-14700K 14th Gen Processor", brand: "Intel", category: "processor", price: 42000, image: "cpu", highlights: ["20 Cores, 28 Threads", "Up to 5.60 GHz", "LGA1700 socket"], attributes: { cores: "20", threads: "28", processor: "Intel Core i7", ...INTEL_12_14 }, warranty: "3 Years" },
  { name: "Intel Core Ultra 7 265K Desktop Processor", brand: "Intel", category: "processor", price: 46000, image: "cpu", highlights: ["20 Cores, 20 Threads", "Up to 5.50 GHz", "LGA1851 socket"], attributes: { cores: "20", threads: "20", processor: "Intel Core Ultra 7", socket: "LGA1851", memory_support: "DDR5" }, warranty: "3 Years", stock: "pre_order" },
  { name: "AMD Ryzen 5 5600 Desktop Processor", brand: "AMD", category: "processor", price: 12500, image: "cpu", highlights: ["6 Cores, 12 Threads", "Up to 4.40 GHz", "AM4 socket"], attributes: { cores: "6", threads: "12", processor: "AMD Ryzen 5", socket: "AM4", memory_support: "DDR4" }, warranty: "3 Years" },
  { name: "AMD Ryzen 7 5700X Desktop Processor", brand: "AMD", category: "processor", price: 17500, image: "cpu", highlights: ["8 Cores, 16 Threads", "Up to 4.60 GHz", "AM4 socket"], attributes: { cores: "8", threads: "16", processor: "AMD Ryzen 7", socket: "AM4", memory_support: "DDR4" }, warranty: "3 Years" },
  { name: "AMD Ryzen 5 7600 Desktop Processor", brand: "AMD", category: "processor", price: 21500, image: "cpu", highlights: ["6 Cores, 12 Threads", "Up to 5.10 GHz", "AM5 socket"], attributes: { cores: "6", threads: "12", processor: "AMD Ryzen 5", socket: "AM5", memory_support: "DDR5" }, warranty: "3 Years" },
  { name: "AMD Ryzen 7 7800X3D Desktop Processor", brand: "AMD", category: "processor", price: 48000, image: "cpu", highlights: ["8 Cores, 16 Threads", "96MB L3 cache", "AM5 socket"], attributes: { cores: "8", threads: "16", processor: "AMD Ryzen 7", socket: "AM5", memory_support: "DDR5" }, warranty: "3 Years" },
  { name: "AMD Ryzen 9 9900X Desktop Processor", brand: "AMD", category: "processor", price: 52000, image: "cpu", highlights: ["12 Cores, 24 Threads", "Up to 5.60 GHz", "AM5 socket"], attributes: { cores: "12", threads: "24", processor: "AMD Ryzen 9", socket: "AM5", memory_support: "DDR5" }, warranty: "3 Years", stock: "out_of_stock" },
]);

const motherboards = parts("mb", [
  { name: "MSI PRO H610M-E DDR4 Micro ATX Motherboard", brand: "MSI", category: "motherboard", price: 10500, image: "motherboard", highlights: ["Intel H610 chipset", "LGA1700, DDR4", "Micro ATX"], attributes: { chipset: "Intel H610", socket: "LGA1700", memory_type: "DDR4" }, warranty: "3 Years" },
  { name: "MSI PRO B760M-E DDR4 Micro ATX Motherboard", brand: "MSI", category: "motherboard", price: 13000, image: "motherboard", highlights: ["Intel B760 chipset", "LGA1700, DDR4", "Micro ATX"], attributes: { chipset: "Intel B760", socket: "LGA1700", memory_type: "DDR4" }, warranty: "3 Years" },
  { name: "ASUS PRIME Z790-P WIFI DDR5 ATX Motherboard", brand: "ASUS", category: "motherboard", price: 28000, image: "motherboard", highlights: ["Intel Z790 chipset", "LGA1700, DDR5", "Wi-Fi 6"], attributes: { chipset: "Intel Z790", socket: "LGA1700", memory_type: "DDR5" }, warranty: "3 Years" },
  { name: "ASUS PRIME Z890-P WIFI DDR5 ATX Motherboard", brand: "ASUS", category: "motherboard", price: 33000, image: "motherboard", highlights: ["Intel Z890 chipset", "LGA1851, DDR5", "Wi-Fi 7"], attributes: { chipset: "Intel Z890", socket: "LGA1851", memory_type: "DDR5" }, warranty: "3 Years" },
  { name: "Gigabyte B550M K DDR4 Micro ATX Motherboard", brand: "Gigabyte", category: "motherboard", price: 11500, image: "motherboard", highlights: ["AMD B550 chipset", "AM4, DDR4", "Micro ATX"], attributes: { chipset: "AMD B550", socket: "AM4", memory_type: "DDR4" }, warranty: "3 Years" },
  { name: "MSI B650M GAMING PLUS WIFI DDR5 Motherboard", brand: "MSI", category: "motherboard", price: 21000, image: "motherboard", highlights: ["AMD B650 chipset", "AM5, DDR5", "Wi-Fi 6E"], attributes: { chipset: "AMD B650", socket: "AM5", memory_type: "DDR5" }, warranty: "3 Years" },
  { name: "ASUS TUF GAMING B650-PLUS WIFI DDR5 Motherboard", brand: "ASUS", category: "motherboard", price: 26000, image: "motherboard", highlights: ["AMD B650 chipset", "AM5, DDR5", "ATX"], attributes: { chipset: "AMD B650", socket: "AM5", memory_type: "DDR5" }, warranty: "3 Years" },
]);

const memory = parts("ram", [
  { name: "Kingston FURY Beast 8GB DDR4 3200MHz Desktop RAM", brand: "Kingston", category: "ram", price: 2400, image: "ram", highlights: ["8GB DDR4", "3200MHz"], attributes: { memory: "8GB", memory_type: "DDR4" }, warranty: "Lifetime" },
  { name: "G.Skill Ripjaws V 16GB DDR4 3600MHz Desktop RAM", brand: "G.Skill", category: "ram", price: 4600, image: "ram", highlights: ["16GB DDR4", "3600MHz"], attributes: { memory: "16GB", memory_type: "DDR4" }, warranty: "Lifetime" },
  { name: "Kingston FURY Beast 16GB DDR5 5600MHz Desktop RAM", brand: "Kingston", category: "ram", price: 6200, image: "ram", highlights: ["16GB DDR5", "5600MHz"], attributes: { memory: "16GB", memory_type: "DDR5" }, warranty: "Lifetime" },
  { name: "TeamGroup T-Force Delta RGB 16GB DDR5 6000MHz Desktop RAM", brand: "TeamGroup", category: "ram", price: 7200, image: "ram", highlights: ["16GB DDR5", "6000MHz, RGB"], attributes: { memory: "16GB", memory_type: "DDR5" }, warranty: "Lifetime" },
  { name: "Corsair Vengeance 32GB (2x16GB) DDR5 6000MHz Desktop RAM", brand: "Corsair", category: "ram", price: 13500, image: "ram", highlights: ["32GB kit DDR5", "6000MHz"], attributes: { memory: "32GB", memory_type: "DDR5" }, warranty: "Lifetime" },
]);

const storage = parts("ssd", [
  { name: "Kingston NV3 500GB NVMe M.2 SSD", brand: "Kingston", category: "ssd", price: 4300, image: "ssd", highlights: ["500GB NVMe Gen4", "Up to 5000MB/s read"], attributes: { storage: "500GB" } },
  { name: "Samsung 990 EVO Plus 1TB NVMe M.2 SSD", brand: "Samsung", category: "ssd", price: 11500, image: "ssd", highlights: ["1TB NVMe Gen4", "Up to 7250MB/s read"], attributes: { storage: "1TB" } },
  { name: "Lexar NM790 2TB NVMe M.2 SSD", brand: "Lexar", category: "ssd", price: 17500, image: "ssd", highlights: ["2TB NVMe Gen4", "Up to 7400MB/s read"], attributes: { storage: "2TB" } },
  { name: "Crucial BX500 480GB 2.5-inch SATA SSD", brand: "Crucial", category: "ssd", price: 3600, image: "ssd", highlights: ["480GB SATA III", "Up to 540MB/s read"], attributes: { storage: "480GB" } },
]);

const graphics = parts("gpu", [
  { name: "Gigabyte GeForce RTX 3050 WINDFORCE OC 6GB Graphics Card", brand: "Gigabyte", category: "graphics-card", price: 25000, image: "gpu", highlights: ["6GB GDDR6", "PCIe 4.0"], attributes: { graphics: "NVIDIA" }, warranty: "3 Years" },
  { name: "MSI GeForce RTX 4060 VENTUS 2X 8GB Graphics Card", brand: "MSI", category: "graphics-card", price: 38000, image: "gpu", highlights: ["8GB GDDR6", "DLSS 3"], attributes: { graphics: "NVIDIA" }, warranty: "3 Years" },
  { name: "ASUS Dual GeForce RTX 5060 8GB Graphics Card", brand: "ASUS", category: "graphics-card", price: 42000, image: "gpu", highlights: ["8GB GDDR7", "DLSS 4"], attributes: { graphics: "NVIDIA" }, warranty: "3 Years" },
  { name: "Gigabyte GeForce RTX 5070 WINDFORCE 12GB Graphics Card", brand: "Gigabyte", category: "graphics-card", price: 75000, image: "gpu", highlights: ["12GB GDDR7", "DLSS 4"], attributes: { graphics: "NVIDIA" }, warranty: "3 Years", stock: "pre_order" },
  { name: "Sapphire PULSE Radeon RX 7600 8GB Graphics Card", brand: "Sapphire", category: "graphics-card", price: 34000, image: "gpu", highlights: ["8GB GDDR6", "FSR 3"], attributes: { graphics: "AMD Radeon" }, warranty: "3 Years" },
  { name: "Intel Arc B580 Limited Edition 12GB Graphics Card", brand: "Intel", category: "graphics-card", price: 36000, image: "gpu", highlights: ["12GB GDDR6", "XeSS 2"], attributes: { graphics: "Intel Arc" }, warranty: "3 Years" },
]);

const powerSupplies = parts("psu", [
  { name: "Corsair CX550 550W 80 Plus Bronze Power Supply", brand: "Corsair", category: "power-supply", price: 6800, image: "psu", highlights: ["550W", "80 Plus Bronze"], warranty: "5 Years" },
  { name: "Cooler Master MWE 750 Gold V2 Full Modular Power Supply", brand: "Cooler Master", category: "power-supply", price: 11800, image: "psu", highlights: ["750W", "80 Plus Gold, fully modular"], warranty: "5 Years" },
  { name: "DeepCool PN850M 850W 80 Plus Gold Power Supply", brand: "DeepCool", category: "power-supply", price: 13500, image: "psu", highlights: ["850W", "ATX 3.1, PCIe 5.1"], warranty: "7 Years" },
]);

const coolers = parts("cool", [
  { name: "DeepCool AK400 CPU Air Cooler", brand: "DeepCool", category: "cpu-cooler", price: 3300, image: "cooler", highlights: ["4 heat pipes", "LGA1700 / AM5 / AM4"] },
  { name: "Thermalright Peerless Assassin 120 SE CPU Air Cooler", brand: "Thermalright", category: "cpu-cooler", price: 4200, image: "cooler", highlights: ["Dual tower, 6 heat pipes", "LGA1700 / AM5 / AM4"] },
  { name: "DeepCool LE520 240mm ARGB Liquid CPU Cooler", brand: "DeepCool", category: "cpu-cooler", price: 7200, image: "cooler", highlights: ["240mm radiator", "ARGB"] },
  { name: "Lian Li Galahad II Trinity 360mm Liquid CPU Cooler", brand: "Lian Li", category: "cpu-cooler", price: 17500, image: "cooler", highlights: ["360mm radiator", "ARGB pump head"] },
]);

const cases = parts("case", [
  { name: "Antec AX20 Mid Tower ATX Casing", brand: "Antec", category: "casing", price: 4200, image: "case", highlights: ["Mid tower, ATX", "Tempered glass"] },
  { name: "DeepCool CH560 ARGB Mid Tower Casing", brand: "DeepCool", category: "casing", price: 7900, image: "case", highlights: ["4 ARGB fans included", "Mesh front"] },
  { name: "Montech AIR 903 MAX E-ATX Casing", brand: "Montech", category: "casing", price: 8500, image: "case", highlights: ["E-ATX support", "4 fans included"] },
  { name: "Lian Li LANCOOL 216 ARGB Mid Tower Casing", brand: "Lian Li", category: "casing", price: 11500, image: "case", highlights: ["2x 160mm ARGB fans", "High airflow"] },
]);

const monitors = parts("mon", [
  { name: "MSI PRO MP243X 24-inch FHD 100Hz IPS Monitor", brand: "MSI", category: "ips-monitor", price: 11500, image: "monitor", highlights: ["23.8-inch IPS", "1920x1080, 100Hz"] },
  { name: "ASUS TUF Gaming VG249Q3A 24-inch FHD 180Hz Gaming Monitor", brand: "ASUS", category: "gaming-monitor", price: 17500, image: "monitor", highlights: ["23.8-inch Fast IPS", "180Hz, 1ms"] },
  { name: "Gigabyte G27Q 27-inch QHD 170Hz Gaming Monitor", brand: "Gigabyte", category: "gaming-monitor", price: 31000, image: "monitor", highlights: ["27-inch IPS", "2560x1440, 170Hz"] },
  { name: "Samsung Odyssey G5 32-inch QHD 165Hz Curved Gaming Monitor", brand: "Samsung", category: "curved-monitor", price: 34000, image: "monitor", highlights: ["32-inch VA, 1000R", "2560x1440, 165Hz"] },
]);

const fans = parts("fan", [
  { name: "Arctic P12 PWM PST 120mm Case Fan", brand: "Arctic", category: "case-fan", price: 1100, image: "fan", highlights: ["120mm PWM", "Daisy-chain PST"], discount: 0 },
  { name: "DeepCool FC120 ARGB 120mm Case Fan (3-Pack)", brand: "DeepCool", category: "case-fan", price: 3900, image: "fan", highlights: ["3x 120mm", "ARGB, hub included"] },
  { name: "Lian Li UNI FAN SL120 V2 ARGB Case Fan (3-Pack)", brand: "Lian Li", category: "case-fan", price: 9500, image: "fan", highlights: ["3x 120mm", "Modular daisy-chain"] },
]);

const upsUnits = parts("ups", [
  { name: "Power Guard 1200VA Offline UPS", brand: "Power Guard", category: "ups", price: 6200, image: "ups", highlights: ["1200VA / 720W", "Offline"], warranty: "1 Year" },
  { name: "Apollo 1200VA Line Interactive UPS", brand: "Apollo", category: "ups", price: 6800, image: "ups", highlights: ["1200VA", "Line interactive"], warranty: "1 Year" },
  { name: "APC BX1100C-IN 1100VA Back-UPS", brand: "APC", category: "ups", price: 9800, image: "ups", highlights: ["1100VA / 660W", "AVR"], warranty: "2 Years" },
]);

const software = parts("sw", [
  { name: "Microsoft Windows 11 Home OEM License", brand: "Microsoft", category: "software", price: 17500, image: "software", highlights: ["64-bit", "Lifetime license"], discount: 0 },
  { name: "Microsoft Windows 11 Pro OEM License", brand: "Microsoft", category: "software", price: 21000, image: "software", highlights: ["64-bit", "BitLocker, Remote Desktop"], discount: 0 },
  { name: "Microsoft Office Home 2024 License", brand: "Microsoft", category: "software", price: 22000, image: "software", highlights: ["Word, Excel, PowerPoint", "One-time purchase"], discount: 0 },
]);

const peripherals = parts("acc", [
  { name: "Logitech G102 Lightsync RGB Gaming Mouse", brand: "Logitech", category: "logitech-mouse", price: 1950, image: "mouse", highlights: ["8000 DPI", "RGB lighting"] },
  { name: "A4Tech Bloody A90 Gaming Mouse", brand: "A4Tech", category: "a4tech-mouse", price: 2299, image: "mouse", highlights: ["4000 CPI", "Light Strike switches"] },
  { name: "Fantech Helios UX3 Wireless Gaming Mouse", brand: "Fantech", category: "fantech-mouse", price: 1350, image: "mouse", highlights: ["Wireless 2.4GHz", "Lightweight"] },
  { name: "Logitech G413 SE Mechanical Gaming Keyboard", brand: "Logitech", category: "logitech-keyboard", price: 5900, image: "keyboard", highlights: ["Tactile mechanical switches", "White backlight"] },
  { name: "Fantech MAXFIT61 MK857 Mechanical Keyboard", brand: "Fantech", category: "fantech-keyboard", price: 2950, image: "keyboard", highlights: ["60% layout", "Hot-swappable"] },
  { name: "Redragon K552 Kumara RGB Mechanical Keyboard", brand: "Redragon", category: "redragon-keyboard", price: 3400, image: "keyboard", highlights: ["TKL layout", "Red switches"], stock: "out_of_stock" },
  { name: "Fantech HG11 Captain 7.1 Gaming Headphone", brand: "Fantech", category: "fantech-headphone", price: 2250, image: "headphone", highlights: ["7.1 virtual surround", "USB"] },
  { name: "Havit H2002d 3.5mm Gaming Headphone", brand: "Havit", category: "havit-headphone", price: 1900, image: "headphone", highlights: ["50mm drivers", "Detachable mic"] },
  { name: "Redragon H510 Zeus X RGB Wireless Gaming Headphone", brand: "Redragon", category: "redragon-headphone", price: 4900, image: "headphone", highlights: ["Wireless + wired", "7.1 surround"] },
]);

export const pcParts: Product[] = [
  ...processors,
  ...motherboards,
  ...memory,
  ...storage,
  ...graphics,
  ...powerSupplies,
  ...coolers,
  ...cases,
  ...monitors,
  ...fans,
  ...upsUnits,
  ...software,
  ...peripherals,
];

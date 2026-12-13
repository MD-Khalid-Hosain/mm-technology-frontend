import type { CategoryIconName } from "@/types/category";

/* Limits and choices shared by the category / brand forms (client) and their checks (server). */

export const MAX_CATEGORY_NAME = 80;
/** Top SEO text (HTML characters). */
export const MAX_CATEGORY_INTRO_HTML = 10_000;
export const MAX_CATEGORY_SEO_HTML = 30_000;
export const MAX_BRAND_NAME = 60;
export const MAX_SLUG = 120;

/** Icons available for home page category tiles (components/ui/CategoryIcon.tsx). */
export const CATEGORY_ICONS: { value: CategoryIconName; label: string }[] = [
  { value: "laptop", label: "Laptop" },
  { value: "desktop", label: "Desktop PC" },
  { value: "cpu", label: "Processor" },
  { value: "circuit-board", label: "Motherboard" },
  { value: "gpu", label: "Graphics card" },
  { value: "memory-stick", label: "RAM" },
  { value: "hard-drive", label: "Storage / SSD" },
  { value: "pc-case", label: "Casing" },
  { value: "fan", label: "Cooling / fan" },
  { value: "battery-charging", label: "UPS / battery" },
  { value: "power", label: "Power supply" },
  { value: "monitor", label: "Monitor" },
  { value: "keyboard", label: "Keyboard" },
  { value: "mouse", label: "Mouse" },
  { value: "headphones", label: "Headphones" },
  { value: "speaker", label: "Speaker" },
  { value: "mic", label: "Microphone" },
  { value: "webcam", label: "Webcam" },
  { value: "gamepad", label: "Gaming" },
  { value: "chair", label: "Gaming chair" },
  { value: "smartphone", label: "Mobile phone" },
  { value: "phone-tablet", label: "Phone & tablet" },
  { value: "tablet", label: "Tablet" },
  { value: "watch", label: "Smart watch" },
  { value: "camera", label: "Camera" },
  { value: "cctv", label: "Security / CCTV" },
  { value: "tv", label: "TV" },
  { value: "projector", label: "Projector" },
  { value: "printer", label: "Printer" },
  { value: "router", label: "Router" },
  { value: "network", label: "Networking" },
  { value: "server", label: "Server" },
  { value: "cable", label: "Cable" },
  { value: "usb", label: "USB / accessories" },
  { value: "software", label: "Software" },
  { value: "appliance", label: "Appliance" },
  { value: "box", label: "Other" },
];

import {
  AppWindow,
  Armchair,
  BatteryCharging,
  Box,
  Cable,
  Camera,
  Cctv,
  CircuitBoard,
  Computer,
  Cpu,
  Fan,
  Gamepad2,
  Gpu,
  HardDrive,
  Headphones,
  Keyboard,
  Laptop,
  MemoryStick,
  Mic,
  Monitor,
  Mouse,
  Network,
  PcCase,
  PlugZap,
  Printer,
  Projector,
  Refrigerator,
  Router,
  Server,
  Smartphone,
  Speaker,
  Tablet,
  TabletSmartphone,
  Tv,
  Usb,
  Watch,
  Webcam,
  type LucideIcon,
} from "lucide-react";
import type { CategoryIconName } from "@/types/category";

const iconMap: Record<CategoryIconName, LucideIcon> = {
  laptop: Laptop,
  desktop: Computer,
  cpu: Cpu,
  "circuit-board": CircuitBoard,
  gpu: Gpu,
  "memory-stick": MemoryStick,
  "hard-drive": HardDrive,
  monitor: Monitor,
  box: Box,
  keyboard: Keyboard,
  mouse: Mouse,
  headphones: Headphones,
  router: Router,
  printer: Printer,
  "battery-charging": BatteryCharging,
  watch: Watch,
  "pc-case": PcCase,
  fan: Fan,
  gamepad: Gamepad2,
  chair: Armchair,
  smartphone: Smartphone,
  tablet: Tablet,
  camera: Camera,
  webcam: Webcam,
  tv: Tv,
  speaker: Speaker,
  mic: Mic,
  projector: Projector,
  server: Server,
  network: Network,
  cctv: Cctv,
  cable: Cable,
  usb: Usb,
  power: PlugZap,
  software: AppWindow,
  "phone-tablet": TabletSmartphone,
  appliance: Refrigerator,
};

type CategoryIconProps = {
  name: CategoryIconName;
  className?: string;
  /** Thinner lines suit the large home page tiles. */
  strokeWidth?: number;
};

export function CategoryIcon({ name, className = "h-7 w-7", strokeWidth = 1.5 }: CategoryIconProps) {
  const Icon = iconMap[name] ?? Box;
  return <Icon className={`text-primary ${className}`} strokeWidth={strokeWidth} aria-hidden />;
}

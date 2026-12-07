import {
  BatteryCharging,
  Box,
  CircuitBoard,
  Cpu,
  Gpu,
  HardDrive,
  Headphones,
  Keyboard,
  Laptop,
  MemoryStick,
  Monitor,
  Mouse,
  PcCase,
  Printer,
  Router,
  Watch,
  type LucideIcon,
} from "lucide-react";
import type { CategoryIconName } from "@/types/category";

const iconMap: Record<CategoryIconName, LucideIcon> = {
  laptop: Laptop,
  desktop: PcCase,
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
};

type CategoryIconProps = {
  name: CategoryIconName;
  className?: string;
};

export function CategoryIcon({ name, className = "h-7 w-7" }: CategoryIconProps) {
  const Icon = iconMap[name] ?? Box;
  return <Icon className={`text-primary ${className}`} strokeWidth={1.5} aria-hidden />;
}

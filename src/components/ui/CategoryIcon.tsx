import {
  BatteryCharging,
  Box,
  Cpu,
  CircuitBoard,
  HardDrive,
  Headphones,
  Keyboard,
  Laptop,
  MemoryStick,
  Monitor,
  Mouse,
  Printer,
  Router,
  Watch,
  type LucideIcon,
} from "lucide-react";

const iconMap: Record<string, LucideIcon> = {
  laptop: Laptop,
  monitor: Monitor,
  cpu: Cpu,
  "circuit-board": CircuitBoard,
  gpu: Cpu,
  "memory-stick": MemoryStick,
  "hard-drive": HardDrive,
  display: Monitor,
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
  name: string;
  className?: string;
};

export function CategoryIcon({ name, className = "h-7 w-7" }: CategoryIconProps) {
  const Icon = iconMap[name] ?? Box;
  return <Icon className={`text-primary ${className}`} strokeWidth={1.5} />;
}
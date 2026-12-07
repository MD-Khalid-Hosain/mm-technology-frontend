import {
  AppWindow,
  BatteryCharging,
  CircuitBoard,
  Cpu,
  Fan,
  Gpu,
  HardDrive,
  Headphones,
  Keyboard,
  MemoryStick,
  Monitor,
  Mouse,
  PcCase,
  PlugZap,
  Snowflake,
  type LucideIcon,
} from "lucide-react";
import type { BuilderIconName } from "@/types/pc-builder";

const icons: Record<BuilderIconName, LucideIcon> = {
  cpu: Cpu,
  "circuit-board": CircuitBoard,
  "memory-stick": MemoryStick,
  "hard-drive": HardDrive,
  gpu: Gpu,
  plug: PlugZap,
  cooler: Snowflake,
  "pc-case": PcCase,
  monitor: Monitor,
  fan: Fan,
  battery: BatteryCharging,
  software: AppWindow,
  mouse: Mouse,
  keyboard: Keyboard,
  headphones: Headphones,
};

export function BuilderIcon({ name, className }: { name: BuilderIconName; className?: string }) {
  const Icon = icons[name];
  return <Icon className={className} strokeWidth={1.5} aria-hidden />;
}

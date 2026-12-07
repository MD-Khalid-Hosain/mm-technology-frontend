import type { BuilderGroup } from "@/types/pc-builder";

/*
 * PC Builder slots. Mock of the Laravel `GET /api/pc-builder/components`
 * response; `categorySlugs` decide which products each picker lists.
 */
export const builderGroups: BuilderGroup[] = [
  {
    id: "core",
    title: "Core Components",
    components: [
      { key: "processor", label: "Processor", icon: "cpu", required: true, categorySlugs: ["processor"] },
      {
        key: "motherboard",
        label: "Motherboard",
        icon: "circuit-board",
        required: true,
        dependsOn: "processor",
        categorySlugs: ["motherboard"],
      },
      { key: "ram", label: "RAM", icon: "memory-stick", required: true, dependsOn: "processor", categorySlugs: ["ram"] },
      { key: "storage", label: "Storage", icon: "hard-drive", required: true, categorySlugs: ["ssd"] },
      { key: "graphics-card", label: "Graphics Card", icon: "gpu", categorySlugs: ["graphics-card"] },
      { key: "power-supply", label: "Power Supply", icon: "plug", categorySlugs: ["power-supply"] },
      { key: "cpu-cooler", label: "CPU Cooler", icon: "cooler", categorySlugs: ["cpu-cooler"] },
      { key: "casing", label: "Casing", icon: "pc-case", categorySlugs: ["casing"] },
    ],
  },
  {
    id: "peripherals",
    title: "Peripherals & Others",
    components: [
      { key: "monitor", label: "Monitor", icon: "monitor", categorySlugs: ["monitor"] },
      { key: "case-fan", label: "Case Fan", icon: "fan", categorySlugs: ["case-fan"] },
      { key: "ups", label: "UPS", icon: "battery", categorySlugs: ["ups"] },
      { key: "software", label: "Software", icon: "software", categorySlugs: ["software"] },
    ],
  },
  {
    id: "accessories",
    title: "Accessories",
    components: [
      { key: "mouse", label: "Mouse", icon: "mouse", categorySlugs: ["mouse"] },
      { key: "keyboard", label: "Keyboard", icon: "keyboard", categorySlugs: ["keyboard"] },
      { key: "headphone", label: "Headphone", icon: "headphones", categorySlugs: ["headphone"] },
    ],
  },
];

import type { SpecTemplate } from "@/types/admin-product";

/*
 * Specification starters for the admin product form. Mock data: Laravel
 * serves these from GET /api/admin/spec-templates (spec_templates table).
 * A template matches its categories and every sub-category.
 */

const warranty = { title: "Warranty", labels: ["Warranty"] };

export const specTemplates: SpecTemplate[] = [
  {
    id: "laptop",
    name: "Laptop",
    categorySlugs: ["laptop"],
    groups: [
      {
        title: "Processor",
        labels: ["Processor Brand", "Processor Model", "Generation", "Cores / Threads", "Base Frequency", "Max Turbo Frequency", "Cache"],
      },
      { title: "Display", labels: ["Screen Size", "Resolution", "Panel Type", "Refresh Rate", "Display Features"] },
      { title: "Memory", labels: ["RAM", "RAM Type", "Max Supported RAM"] },
      { title: "Storage", labels: ["Storage Type", "Capacity", "Extra M.2 Slot"] },
      { title: "Graphics", labels: ["Graphics Model", "Graphics Memory"] },
      { title: "Keyboard & Touchpad", labels: ["Keyboard", "Touchpad"] },
      { title: "Camera & Audio", labels: ["Webcam", "Speaker", "Microphone"] },
      { title: "Ports & Connectivity", labels: ["USB Ports", "HDMI", "Audio Jack", "Wi-Fi", "Bluetooth"] },
      { title: "Battery", labels: ["Battery Capacity", "Power Adapter"] },
      { title: "Physical", labels: ["Color", "Dimensions", "Weight"] },
      { title: "Software", labels: ["Operating System"] },
      warranty,
    ],
  },
  {
    id: "desktop",
    name: "Desktop PC",
    categorySlugs: ["desktop"],
    groups: [
      { title: "Processor", labels: ["Processor Model", "Cores / Threads", "Max Turbo Frequency"] },
      { title: "Motherboard", labels: ["Motherboard Model", "Chipset"] },
      { title: "Memory", labels: ["RAM", "RAM Type"] },
      { title: "Storage", labels: ["SSD", "HDD"] },
      { title: "Graphics", labels: ["Graphics Card", "Graphics Memory"] },
      { title: "Power & Casing", labels: ["Power Supply", "Casing", "Cooler"] },
      { title: "Software", labels: ["Operating System"] },
      warranty,
    ],
  },
  {
    id: "processor",
    name: "Processor",
    categorySlugs: ["processor"],
    groups: [
      { title: "General", labels: ["Brand", "Model", "Socket", "Generation"] },
      { title: "Performance", labels: ["Cores", "Threads", "Base Frequency", "Max Turbo Frequency", "Cache", "TDP"] },
      { title: "Memory", labels: ["Memory Support", "Max Memory"] },
      { title: "Graphics", labels: ["Integrated Graphics"] },
      warranty,
    ],
  },
  {
    id: "motherboard",
    name: "Motherboard",
    categorySlugs: ["motherboard"],
    groups: [
      { title: "General", labels: ["Model", "Chipset", "Socket", "Form Factor", "Supported Processors"] },
      { title: "Memory", labels: ["Memory Type", "Memory Slots", "Max Memory", "Supported Speed"] },
      { title: "Storage & Expansion", labels: ["M.2 Slots", "SATA Ports", "PCIe x16 Slots"] },
      { title: "Connectivity", labels: ["LAN", "Wi-Fi", "Bluetooth"] },
      { title: "Rear I/O", labels: ["USB Ports", "Video Outputs", "Audio"] },
      warranty,
    ],
  },
  {
    id: "graphics-card",
    name: "Graphics Card",
    categorySlugs: ["graphics-card"],
    groups: [
      { title: "General", labels: ["Chipset", "Model"] },
      { title: "Memory", labels: ["Memory Size", "Memory Type", "Memory Bus"] },
      { title: "Clock", labels: ["Base Clock", "Boost Clock"] },
      { title: "Outputs", labels: ["HDMI", "DisplayPort"] },
      { title: "Power", labels: ["Recommended PSU", "Power Connectors"] },
      { title: "Physical", labels: ["Dimensions", "Slot Size"] },
      warranty,
    ],
  },
  {
    id: "ram",
    name: "RAM",
    categorySlugs: ["ram"],
    groups: [
      { title: "General", labels: ["Model", "Capacity", "Memory Type", "Speed", "CAS Latency", "Voltage", "Heat Sink / RGB"] },
      warranty,
    ],
  },
  {
    id: "ssd",
    name: "SSD",
    categorySlugs: ["ssd"],
    groups: [
      { title: "General", labels: ["Model", "Capacity", "Form Factor", "Interface"] },
      { title: "Performance", labels: ["Sequential Read", "Sequential Write"] },
      { title: "Reliability", labels: ["Endurance (TBW)", "MTBF"] },
      warranty,
    ],
  },
  {
    id: "power-supply",
    name: "Power Supply",
    categorySlugs: ["power-supply"],
    groups: [
      { title: "General", labels: ["Wattage", "Efficiency Rating", "Modular", "Form Factor", "Fan Size"] },
      { title: "Connectors", labels: ["CPU Connectors", "PCIe Connectors", "SATA Connectors"] },
      { title: "Protection", labels: ["Protections"] },
      warranty,
    ],
  },
  {
    id: "casing",
    name: "Casing",
    categorySlugs: ["casing"],
    groups: [
      { title: "General", labels: ["Model", "Case Type", "Motherboard Support", "Color", "Side Panel"] },
      { title: "Cooling", labels: ["Pre-installed Fans", "Fan Support", "Radiator Support"] },
      { title: "Clearance", labels: ["Max GPU Length", "Max CPU Cooler Height"] },
      { title: "Front I/O", labels: ["Front Ports"] },
      warranty,
    ],
  },
  {
    id: "cooling",
    name: "CPU Cooler / Case Fan",
    categorySlugs: ["cpu-cooler", "case-fan"],
    groups: [
      { title: "General", labels: ["Model", "Type", "Socket Support", "Fan Size", "Fan Speed", "Noise Level", "RGB"] },
      warranty,
    ],
  },
  {
    id: "monitor",
    name: "Monitor",
    categorySlugs: ["monitor"],
    groups: [
      { title: "Display", labels: ["Screen Size", "Panel Type", "Resolution", "Refresh Rate", "Response Time", "Aspect Ratio", "Brightness"] },
      { title: "Connectivity", labels: ["HDMI", "DisplayPort", "Audio Out"] },
      { title: "Features", labels: ["Adaptive Sync", "HDR", "VESA Mount"] },
      warranty,
    ],
  },
  {
    id: "router",
    name: "Router / Networking",
    categorySlugs: ["networking"],
    groups: [
      { title: "General", labels: ["Model", "Wi-Fi Standard", "Speed", "Frequency Bands", "Antennas"] },
      { title: "Ports", labels: ["WAN Ports", "LAN Ports", "USB"] },
      warranty,
    ],
  },
  {
    id: "ups",
    name: "UPS",
    categorySlugs: ["power"],
    groups: [
      { title: "General", labels: ["Model", "Capacity", "Topology", "Backup Time", "Output Sockets", "Battery"] },
      warranty,
    ],
  },
  {
    id: "peripheral",
    name: "Keyboard / Mouse / Headphone",
    categorySlugs: ["keyboard", "mouse", "headphone", "gaming-mouse"],
    groups: [
      { title: "General", labels: ["Model", "Connection", "Switch / Sensor", "DPI / Driver Size", "RGB", "Cable Length", "Color"] },
      { title: "Compatibility", labels: ["Compatibility"] },
      warranty,
    ],
  },
  {
    id: "general",
    name: "General product",
    categorySlugs: [],
    groups: [{ title: "General", labels: ["Brand", "Model", "Color"] }, warranty],
  },
];

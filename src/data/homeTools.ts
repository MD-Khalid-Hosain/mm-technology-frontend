/*
 * Shortcut tiles above Featured Categories on the home page. In production
 * this list can come from the admin (Homepage settings); `icon` is a key of
 * the map in src/components/home/ToolsSection.tsx.
 */
export type HomeToolIcon = "laptop" | "complaint" | "ac" | "emi";

export type HomeTool = {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  icon: HomeToolIcon;
};

export const homeTools: HomeTool[] = [
  { id: "laptop-finder", title: "Laptop Finder", subtitle: "Find your laptop easily", href: "/laptop", icon: "laptop" },
  { id: "complaint", title: "Raise a Complain", subtitle: "Share your experience", href: "/user/service-requests", icon: "complaint" },
  // Pages not built yet: links are placeholders.
  { id: "ac-ton", title: "AC Ton Calculator", subtitle: "Find the perfect AC", href: "#", icon: "ac" },
  { id: "emi", title: "EMI Calculator", subtitle: "Plan your monthly payment", href: "#", icon: "emi" },
];

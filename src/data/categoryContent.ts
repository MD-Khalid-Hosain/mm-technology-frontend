import type { Category } from "@/types/category";

/*
 * Mock category copy (intro + SEO sections). In production this comes from
 * the Laravel CMS with the category resource.
 */
export const categoryContent: Record<string, Pick<Category, "description" | "seoContent">> = {
  "gaming-desktop": {
    description:
      "Ready-to-play gaming PCs built and tested by MM Technology. Entry-level builds handle eSports titles and everyday work smoothly, mid-range systems deliver high frame rates at 1080p and 1440p, and high-end builds are made for ultra settings, streaming and content creation.",
    seoContent: [
      {
        heading: "Gaming PC Price in Bangladesh",
        paragraphs: [
          "MM Technology assembles every gaming PC with genuine components and official warranty support. Each build is stress-tested before delivery, so your system is ready to play the moment it arrives.",
          "Prices depend mainly on the processor and graphics card. Entry-level builds pair an Intel Core i3 / i5 or AMD Ryzen 5 with a graphics card such as the RTX 3050 or RX 7600. Mid-range builds step up to RTX 4060 / RTX 5060 class graphics, while high-end systems combine Intel Core i7, Core Ultra 7 or AMD Ryzen 7 / 9 processors with RTX 5070 class graphics.",
        ],
      },
      {
        heading: "How to choose the right gaming PC",
        paragraphs: [
          "Start with the games you play and the resolution of your monitor. For 1080p eSports, 16GB of RAM and a 6–8GB graphics card are enough. For AAA games at 1440p, choose 32GB of RAM and a 12GB graphics card. A 1TB NVMe SSD keeps load times short and leaves room for a growing game library.",
          "Need a custom configuration? Use the PC Builder or contact our sales team and we will help you balance performance and budget.",
        ],
      },
    ],
  },
};

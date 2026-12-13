import type { Category } from "@/types/category";

/*
 * Mock category copy: top and bottom SEO text (rich text HTML with
 * placeholders, see src/lib/category-seo.ts) and meta title. In production
 * this comes from the Laravel category resource.
 */
export const categoryContent: Record<string, Pick<Category, "description" | "seoContent" | "metaTitle" | "metaDescription">> = {
  laptop: {
    description:
      "<p>Buy the latest <strong>laptops in Bangladesh</strong> from MM Technology, starting at {min_price}. Every laptop is genuine and comes with official brand warranty.</p>" +
      "<p>Find everyday and student laptops, thin business notebooks, powerful <a href=\"/laptop/gaming-laptop\">gaming laptops</a> and premium ultrabooks from ASUS, Lenovo, HP, Dell, Acer, MSI and Apple. Compare processor, RAM, storage and display, then order online or visit our store.</p>",
    seoContent:
      "<h2>Laptop Price in Bangladesh {year}</h2>" +
      "<p>Laptop prices in Bangladesh start at {min_price} for everyday models and go up to {max_price} for high-end gaming and creator machines. The processor, graphics card, RAM and display decide most of the price.</p>" +
      "<h2>Which laptop should you buy?</h2>" +
      "<ul><li><strong>Students and office work:</strong> Intel Core i3 / i5 or AMD Ryzen 3 / 5, 8–16GB RAM and a 512GB SSD.</li>" +
      "<li><strong>Gaming:</strong> an RTX 4050 or better, 16GB RAM and a 144Hz display.</li>" +
      "<li><strong>Design and video editing:</strong> Core i7 / Ryzen 7 or Apple M-series, 16–32GB RAM and a colour-accurate screen.</li></ul>" +
      "<p>Every laptop from MM Technology comes with official warranty and after-sales support.</p>",
  },
  "gaming-desktop": {
    description:
      "<p>Ready-to-play <strong>gaming PCs</strong> built and tested by MM Technology. Entry-level builds handle eSports titles and everyday work smoothly, mid-range systems deliver high frame rates at 1080p and 1440p, and high-end builds are made for ultra settings, streaming and content creation.</p>" +
      "<p>Choose from {count} gaming PCs priced from {min_price} to {max_price}. Every build uses genuine parts with official warranty, and you can tune any configuration in our <a href=\"/pc-builder\">PC Builder</a>.</p>",
    metaTitle: "Gaming PC Price in Bangladesh {year}",
    seoContent:
      "<h2>Gaming PC Price in Bangladesh</h2>" +
      "<p>MM Technology assembles every gaming PC with genuine components and official warranty support. Each build is stress-tested before delivery, so your system is ready to play the moment it arrives.</p>" +
      "<p>Prices depend mainly on the processor and graphics card. Entry-level builds pair an Intel Core i3 / i5 or AMD Ryzen 5 with a graphics card such as the RTX 3050 or RX 7600. Mid-range builds step up to RTX 4060 / RTX 5060 class graphics, while high-end systems combine Intel Core i7, Core Ultra 7 or AMD Ryzen 7 / 9 processors with RTX 5070 class graphics.</p>" +
      "<h2>How to choose the right gaming PC</h2>" +
      "<p>Start with the games you play and the resolution of your monitor. For 1080p eSports, 16GB of RAM and a 6–8GB graphics card are enough. For AAA games at 1440p, choose 32GB of RAM and a 12GB graphics card. A 1TB NVMe SSD keeps load times short and leaves room for a growing game library.</p>" +
      '<p>Need a custom configuration? Use the <a href="/pc-builder">PC Builder</a> or contact our sales team and we will help you balance performance and budget.</p>',
  },
};

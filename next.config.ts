import type { NextConfig } from "next";

// Product and category images uploaded to Laravel (src/lib/api/config.ts: API_BASE_URL).
const apiUrl = process.env.API_BASE_URL?.trim() ? new URL(process.env.API_BASE_URL.trim()) : null;
// A Laragon / local backend (http://mm-technology-backend.test → 127.0.0.1): let the image
// optimizer fetch from it. Never true for a public API host.
const localApi = apiUrl ? /^(localhost|127\.0\.0\.1|.+\.(test|localhost))$/.test(apiUrl.hostname) : false;

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: {
    remotePatterns: apiUrl ? [new URL("/storage/**", apiUrl)] : [],
    dangerouslyAllowLocalIP: localApi,
  },
  partialPrefetching: true,
  experimental: {
    // The admin product form posts up to 8 images of 2 MB each through a Server Action
    // (default limit 1 MB); /admin also runs through proxy.ts, which buffers 10 MB by default.
    serverActions: { bodySizeLimit: "20mb" },
    proxyClientMaxBodySize: "20mb",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

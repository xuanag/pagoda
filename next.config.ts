import type { NextConfig } from "next";

// Static export for free hosting (Vercel / Cloudflare Pages / GitHub Pages): no server, no database.
// Cache Components and Partial Prefetching are not supported with `output: 'export'`, so they stay off.
// NEXT_PUBLIC_BASE_PATH is set only when the site lives under a sub-path (GitHub Pages: /<repo>).
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  ...(basePath ? { basePath } : {}),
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

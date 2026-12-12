import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // static files in out/, for GitHub Pages or any other file server
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // "/<repository name>" on GitHub Pages, set by the deploy workflow; empty for local builds
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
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

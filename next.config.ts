import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // cacheComponents / partialPrefetching are off on purpose: pages fetch from our
  // own API routes at request time, so there's nothing to cache yet, and plain
  // request-time rendering is easier to reason about. See README → Decisions.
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

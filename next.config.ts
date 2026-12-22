import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Development only: lets the site work when opened as 127.0.0.1 as well as localhost.
  allowedDevOrigins: ["127.0.0.1"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.zionprayerhouse.org",
        pathname: "/wp-content/**",
      },
    ],
  },
};

export default nextConfig;

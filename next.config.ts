import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Development only: lets the site work when opened as 127.0.0.1 as well as localhost.
  allowedDevOrigins: ["127.0.0.1"],
  // The shared event link opens the invitation pop-up, followed by the registration form.
  // Remove this to bring back the separate "About the Event" page.
  async redirects() {
    return [{ source: "/holy-convocation-2027", destination: "/holy-convocation-2027/register", permanent: false }];
  },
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

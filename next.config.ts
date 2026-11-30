import type { NextConfig } from "next";

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
if (!apiUrl) {
  throw new Error("Missing NEXT_PUBLIC_API_URL. Copy .env.example to .env.local.");
}

// The /api proxy waits this long for the backend. An AI call can make two model requests
// (the tutor's reply and its check, or reading a PDF and one retry) of up to 90 seconds each,
// and the default 30 seconds cut them off: the backend finished, but the browser saw an error.
const API_PROXY_TIMEOUT_MS = 4 * 60 * 1000;

const nextConfig: NextConfig = {
  cacheComponents: true,
  experimental: {
    proxyTimeout: API_PROXY_TIMEOUT_MS,
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    // The browser calls /api/* on this origin, and Next.js forwards it to the backend.
    // Auth cookies the backend sets are then first-party to the frontend.
    return [{ source: "/api/:path*", destination: `${apiUrl.replace(/\/$/, "")}/:path*` }];
  },
};

export default nextConfig;

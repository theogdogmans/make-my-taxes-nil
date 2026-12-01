import type { NextConfig } from "next";

// Desktop builds (NIL_DESKTOP=1) compile the UI to static files that the
// Electron app loads directly. Normal builds (Vercel / npm run build) are unchanged.
const isDesktop = process.env.NIL_DESKTOP === "1";

const nextConfig: NextConfig = {
  /* config options here */
  ...(isDesktop
    ? { output: "export" as const, images: { unoptimized: true } }
    : {
        cacheComponents: true,
        partialPrefetching: true,
      }),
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

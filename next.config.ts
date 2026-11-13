import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components / Partial Prefetching are for content that benefits from
  // static prerendering. Every route here is auth-gated and DB/session driven
  // (student & admin dashboards, chat, admin CRUD), so it stays on ordinary
  // dynamic rendering rather than adopting Suspense boundaries app-wide for a
  // prerendering model that wouldn't help this app's actual routes.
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

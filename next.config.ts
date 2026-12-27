import type { NextConfig } from "next";
import retired from "./lib/retired.json";

// Static assets are cached hard at the edge and in the browser. They only change when the site is
// redeployed, and stale-while-revalidate keeps a new version from ever blocking a visit.
const longCache = [{ key: "Cache-Control", value: "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800" }];

// Stills and clips carry a fingerprint in their address (see scripts/make-media.mjs), so a copy never goes stale.
const forever = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    // Installed film templates and the picture backgrounds, footers and heroes load their pictures from here until they are self hosted, so other sites may read them.
    const shared = ["/films/:path*", "/backgrounds/:path*", "/footers/:path*", "/heroes/:path*"].map((source) => ({ source, headers: [...longCache, { key: "Access-Control-Allow-Origin", value: "*" }] }));
    return [...shared, ...["/r/:path*", "/design-md/:path*", "/demo/:path*", "/brand/:path*", "/video/:path*"].map((source) => ({ source, headers: longCache })), ...["/thumbs/:path*", "/clips/:path*"].map((source) => ({ source, headers: forever }))];
  },
  // Components that left the library. Old links land on the listing instead of a dead end.
  async redirects() {
    return [
      { source: `/components/:name(${retired.join("|")})`, destination: "/components", permanent: true },
      { source: "/templates", has: [{ type: "query", key: "category", value: "Application" }], destination: "/templates/apps", permanent: true },
      { source: "/templates", has: [{ type: "query", key: "category", value: "Landing page" }], destination: "/templates", permanent: true },
      { source: "/templates/scroll-websites", destination: "/templates", permanent: true },
    ];
  },
};

export default nextConfig;

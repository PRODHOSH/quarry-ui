import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

/**
 * The site is built into plain files in out/, which Cloudflare serves without running any code.
 * Redirects and headers live in scripts/make-edge.mjs, the API in worker/.
 */
export default function config(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER)
    return {
      images: { unoptimized: true },
      // Sign in, saved items and prompts come from the Worker. Start it with `npm run dev:api`.
      rewrites: async () => [{ source: "/api/:path*", destination: "http://localhost:8787/api/:path*" }],
    };
  return {
    output: "export",
    images: { loader: "custom", loaderFile: "./lib/image-loader.ts", deviceSizes: [640, 1080, 1600], imageSizes: [160, 320] },
  };
}

import type { MetadataRoute } from "next";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return { name: SITE_NAME, short_name: "Quarry", description: SITE_TAGLINE, start_url: "/", display: "browser", background_color: "#090909", theme_color: "#090909", icons: [{ src: "/brand/mark-512.png", sizes: "512x512", type: "image/png" }] };
}

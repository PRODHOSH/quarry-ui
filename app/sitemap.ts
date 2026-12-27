import type { MetadataRoute } from "next";
import { getDesignGroups, getDesignIndex } from "@/lib/design";
import { getDocs } from "@/lib/docs";
import { getItems, getKinds, ownerOf } from "@/lib/registry";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/** Every public page: the sections, each component, template, background, loader and design system. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const top = [...getDocs().map((d) => `/docs/${d.slug}`), "", "/components", "/templates", "/backgrounds", "/loaders", "/design", "/waitlist", "/terms", "/privacy", ...(["components", "templates", "backgrounds"] as const).flatMap((o) => getKinds(o).map((k) => `/${o}/${k.id}`)), ...getDesignGroups().map((g) => `/design/${g.id}`)].map((p) => ({
    url: `${SITE_URL}${p}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.8,
  }));
  const items = getItems().map((i) => ({
    url: `${SITE_URL}/${ownerOf(i)}/${i.name}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: ownerOf(i) === "templates" ? 0.8 : 0.6,
  }));
  const designs = getDesignIndex().map((d) => ({ url: `${SITE_URL}/design/${d.slug}`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.4 }));
  return [...top, ...items, ...designs];
}

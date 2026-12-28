import { getDesignGroups } from "@/lib/design";
import { DOC_GROUPS, getDocs } from "@/lib/docs";
import { getKinds, itemsOf } from "@/lib/registry";
import { isFresh } from "@/lib/rank";
import type { NavSection } from "@/lib/nav-types";

/** Everything the top bar, the sidebar and the search need, built once on the server. */
export function getNav(): NavSection[] {
  const kinds = (owner: "components" | "templates" | "backgrounds") =>
    getKinds(owner).map((k) => ({ title: k.title, href: `/${owner}/${k.id}`, items: k.items.map((i) => ({ title: i.title, href: `/${owner}/${i.name}`, thumb: i.name, fresh: isFresh(i.name) || undefined })) }));
  const docs = getDocs();

  return [
    { id: "components", title: "Components", one: "Component", all: "All components", groups: kinds("components") },
    { id: "templates", title: "Templates", one: "Template", all: "All templates", groups: kinds("templates") },
    { id: "backgrounds", title: "Backgrounds", one: "Background", all: "All backgrounds", groups: kinds("backgrounds") },
    { id: "loaders", title: "Loaders", one: "Loader", all: "All loaders", groups: [{ title: "", items: itemsOf("loaders").map((i) => ({ title: i.title, href: `/loaders/${i.name}`, thumb: i.name })) }] },
    {
      id: "design",
      title: "Brand styles",
      one: "Brand style",
      all: "All brand styles",
      groups: getDesignGroups().map((g) => ({ title: g.title, href: `/design/${g.id}`, items: g.brands.map((d) => ({ title: d.name, href: `/design/${d.slug}`, brand: d.slug })) })),
    },
    { id: "docs", title: "Docs", one: "Docs", groups: DOC_GROUPS.map((g) => ({ title: g, items: docs.filter((d) => d.group === g).map((d) => ({ title: d.title, href: `/docs/${d.slug}` })) })) },
  ];
}

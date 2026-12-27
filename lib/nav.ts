import { getDesignIndex } from "@/lib/design";
import { DOC_GROUPS, getDocs } from "@/lib/docs";
import { getGroups, getPurposes } from "@/lib/registry";
import type { NavSection } from "@/lib/nav-types";

/** Everything the top bar, the sidebar and the search need, built once on the server. */
export function getNav(): NavSection[] {
  const groups = getGroups();
  const items = (id: string, base: string) =>
    (groups.find((g) => g.id === id)?.items ?? []).map((i) => ({ title: i.title, href: `/${base}/${i.name}`, thumb: i.name }));
  const designs = getDesignIndex();
  const docs = getDocs();

  return [
    { id: "components", title: "Components", one: "Component", all: "All components", groups: getPurposes().map((p) => ({ title: p.title, items: p.items.map((i) => ({ title: i.title, href: `/components/${i.name}`, thumb: i.name })) })) },
    { id: "templates", title: "Templates", one: "Template", all: "All templates", groups: [{ title: "", items: items("templates", "templates") }] },
    { id: "backgrounds", title: "Backgrounds", one: "Background", all: "All backgrounds", groups: [{ title: "", items: items("backgrounds", "backgrounds") }] },
    { id: "loaders", title: "Loaders", one: "Loader", all: "All loaders", groups: [{ title: "", items: items("loaders", "loaders") }] },
    {
      id: "design",
      title: "Design systems",
      one: "Design system",
      all: "All design systems",
      groups: Array.from(new Set(designs.map((d) => d.category))).map((c) => ({
        title: c,
        items: designs.filter((d) => d.category === c).map((d) => ({ title: d.name, href: `/design/${d.slug}`, brand: d.slug })),
      })),
    },
    { id: "docs", title: "Docs", one: "Docs", groups: DOC_GROUPS.map((g) => ({ title: g, items: docs.filter((d) => d.group === g).map((d) => ({ title: d.title, href: `/docs/${d.slug}` })) })) },
  ];
}

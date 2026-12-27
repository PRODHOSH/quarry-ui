export type NavItem = { title: string; href: string; /** File name of the still in /thumbs. */ thumb?: string; /** Slug of a brand mark. */ brand?: string };
export type NavSection = {
  id: "components" | "templates" | "backgrounds" | "loaders" | "design" | "docs";
  title: string;
  /** What a single entry is called in search results. */
  one: string;
  /** Label of the link to the listing page. Docs has none. */
  all?: string;
  groups: { title: string; items: NavItem[] }[];
};

export const sectionHref = (s: NavSection) => (s.id === "docs" ? "/docs/introduction" : `/${s.id}`);

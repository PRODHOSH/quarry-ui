export type NavItem = { title: string; href: string; /** File name of the still in /thumbs. */ thumb?: string; /** Slug of a brand mark. */ brand?: string; /** One of the latest arrivals. */ fresh?: true };
export type NavSection = {
  id: "components" | "templates" | "backgrounds" | "loaders" | "design" | "docs";
  title: string;
  /** What a single entry is called in search results. */
  one: string;
  /** Label of the link to the listing page. Docs has none. */
  all?: string;
  /** A group with an href has a page of its own, and the sidebar links to that page. */
  groups: { title: string; href?: string; items: NavItem[] }[];
};

export const sectionHref = (s: NavSection) => (s.id === "docs" ? "/docs/introduction" : `/${s.id}`);

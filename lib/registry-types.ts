/** What the shadcn registry files an item under. The site sorts items by kind instead, see lib/kinds.ts. */
export type Category = "templates" | "sections" | "elements" | "cards" | "navigation" | "backgrounds" | "loaders";

export type RegistryItem = {
  name: string;
  type: "registry:component" | "registry:block";
  title: string;
  description: string;
  categories: Category[];
  dependencies: string[];
  registryDependencies: string[];
  files: { path: string; type: string; target?: string }[];
  docs: string;
  meta: { stage: "center" | "fill"; theme?: import("@/lib/themes").ThemeId; preview?: string; tags?: string[]; wide?: boolean; route?: string; routes?: string[] };
};

/** The name a component is exported under, derived from its registry name. */
export const exportName = (name: string) =>
  name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

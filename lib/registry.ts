import fs from "node:fs";
import path from "node:path";
import registry from "@/registry.json";
import { byKind, type KindGroup } from "@/lib/kinds";
import type { RegistryItem } from "@/lib/registry-types";

const items = registry.items as RegistryItem[];

export function getItems(): RegistryItem[] {
  return items;
}

export function getItem(name: string): RegistryItem | undefined {
  return items.find((item) => item.name === name);
}

export type Owner = "components" | "templates" | "backgrounds" | "loaders";

/** Which top level section an item lives in. */
export function ownerOf(item: RegistryItem): Owner {
  const c = item.categories[0];
  return c === "templates" || c === "backgrounds" || c === "loaders" ? c : "components";
}

/** Every item of a section, in the order of its kinds. */
export const itemsOf = (owner: Owner): RegistryItem[] => (owner === "loaders" ? items.filter((i) => ownerOf(i) === "loaders") : kinds[owner].flatMap((k) => k.items));

const sorted = (owner: Exclude<Owner, "loaders">) => byKind(owner, items.filter((i) => ownerOf(i) === owner));
const kinds = { components: sorted("components"), templates: sorted("templates"), backgrounds: sorted("backgrounds") };

/** The items of a section sorted by kind. Loaders are few enough to be one list. */
export const getKinds = (owner: Owner): KindGroup[] => (owner === "loaders" ? [] : kinds[owner]);

/** The kind an item belongs to, with its neighbours. */
export const getKindOf = (name: string, owner: Owner) => getKinds(owner).find((k) => k.items.some((i) => i.name === name));

export function getNeighbours(name: string, owner: Owner = "components") {
  const ordered = itemsOf(owner);
  const index = ordered.findIndex((item) => item.name === name);
  return {
    previous: index > 0 ? ordered[index - 1] : undefined,
    next: index >= 0 && index < ordered.length - 1 ? ordered[index + 1] : undefined,
  };
}

/** Reads the real source file, so the page, the CLI and the prompts can never drift apart. */
export function getSource(item: RegistryItem): string {
  if (item.categories.includes("templates")) return "";
  return fs.readFileSync(path.join(process.cwd(), "registry", "quarry", `${item.name}.tsx`), "utf8");
}

/**
 * Every file of a multi file item, with the path it is stored at and the path it installs to. Only for pages made at
 * build time: the note in the path keeps the whole project, pictures and all, out of the server code.
 */
export function getFiles(item: RegistryItem) {
  return item.files.map((f) => ({
    path: f.path,
    target: f.target ?? f.path,
    code: fs.readFileSync(path.join(/* turbopackIgnore: true */ process.cwd(), f.path), "utf8"),
  }));
}

export type { RegistryItem };

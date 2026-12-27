import fs from "node:fs";
import path from "node:path";
import registry from "@/registry.json";
import { byPurpose } from "@/lib/purposes";
import { GROUPS, type GroupId, type RegistryItem } from "@/lib/registry-types";

const items = registry.items as RegistryItem[];

export function getItems(): RegistryItem[] {
  return items;
}

export function getItem(name: string): RegistryItem | undefined {
  return items.find((item) => item.name === name);
}

export function getGroups() {
  return GROUPS.map((group) => ({
    ...group,
    items: items.filter((item) => item.categories.includes(group.id)),
  }));
}

/** Every section and element, sorted by what it is for. */
export const getPurposes = () => byPurpose(items.filter((i) => ownerOf(i) === "components"));

/** The purpose a component belongs to, with its neighbours of the same kind. */
export const getPurpose = (name: string) => getPurposes().find((p) => p.items.some((i) => i.name === name));

/** Items in the order they appear in the sidebar, used for previous / next links. */
export function getOrderedItems(): RegistryItem[] {
  const rest = getGroups().filter((g) => g.id !== "sections" && g.id !== "elements");
  return [...getPurposes(), ...rest].flatMap((group) => group.items);
}

export type Owner = "components" | "templates" | "backgrounds" | "loaders";

/** Which top level section an item lives in. */
export function ownerOf(item: RegistryItem): Owner {
  const c = item.categories[0];
  return c === "templates" || c === "backgrounds" || c === "loaders" ? c : "components";
}

export function getNeighbours(name: string, owner: Owner = "components") {
  const ordered = getOrderedItems().filter((i) => ownerOf(i) === owner);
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

/** Every file of a multi file item, with the path it is stored at and the path it installs to. */
export function getFiles(item: RegistryItem) {
  return item.files.map((f) => ({
    path: f.path,
    target: f.target ?? f.path,
    code: fs.readFileSync(path.join(process.cwd(), f.path), "utf8"),
  }));
}

export type { GroupId, RegistryItem };

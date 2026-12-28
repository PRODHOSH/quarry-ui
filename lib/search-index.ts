import { getDesignIndex } from "@/lib/design";
import { getDocs, type Block } from "@/lib/docs";
import { WORDS } from "@/lib/words";
import { getItems, ownerOf } from "@/lib/registry";

const said = (list: Block[]): string => list.map((b) => ("text" in b ? (b.t === "h3" ? b.text : "") : b.t === "cards" ? b.items.map((i) => i.title).join(" ") : b.t === "tabs" ? b.tabs.map((t) => t.label).join(" ") : b.t === "steps" ? b.items.map((i) => i.title).join(" ") : "")).join(" ");

/** Every page with the plain words that lead to it. The search fetches this once, the first time it opens. */
export function searchIndex(): Record<string, string> {
  const add = (text: string) => [...new Set(text.toLowerCase().replace(/[`*]/g, "").split(/[^\p{L}\p{N}@.]+/u).filter((w) => w.length > 1))].join(" ");
  return Object.fromEntries([
    ...getItems().map((i) => {
      return [`/${ownerOf(i)}/${i.name}`, add(`${i.description} ${(i.meta.tags ?? []).join(" ")} ${WORDS[i.name] ?? ""}`)];
    }),
    ...getDocs().map((d) => [`/docs/${d.slug}`, add(`${d.title} ${d.lead} ${said(d.blocks)} docs help guide how`)]),
    ...getDesignIndex().map((d) => [`/design/${d.slug}`, `${d.tagline} ${d.category} brand style design system`.toLowerCase()]),
  ]);
}

import type { Metadata } from "next";
import { BookmarksView } from "@/components/auth/bookmarks-view";
import { getDesignCards } from "@/lib/design";
import { getItems, ownerOf } from "@/lib/registry";

export const metadata: Metadata = { title: "Saved" };

export default function BookmarksPage() {
  const items = getItems().map((i) => ({ name: i.name, title: i.title, owner: ownerOf(i), stage: i.meta.stage, theme: i.meta.theme }));
  return <BookmarksView items={items} designs={getDesignCards()} />;
}

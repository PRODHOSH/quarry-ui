"use client";

import Link from "next/link";
import { useAuth, type BookmarkKind } from "@/components/auth/auth-provider";
import { ComponentCard } from "@/components/site/component-card";
import { GroupHeading } from "@/components/site/page-header";

export type Saveable = { name: string; title: string; kind: BookmarkKind; stage: "center" | "fill" };

/** Signed in only: the last few things you saved, so you can carry on where you stopped. */
export function SavedStrip({ items }: { items: Saveable[] }) {
  const { user, bookmarks } = useAuth();
  if (!user) return null;
  const saved = [...bookmarks].reverse().map((k) => items.find((i) => `${i.kind}:${i.name}` === k)).filter((i): i is Saveable => !!i).slice(0, 4);
  if (!saved.length) return null;
  return (
    <section className="mt-16">
      <GroupHeading title="Saved by you" aside={<Link href="/bookmarks" className="transition-colors hover:text-foreground">See all {bookmarks.size}</Link>} />
      <ul className="grid grid-cols-2 gap-x-5 gap-y-5 lg:grid-cols-4">
        {saved.map((i) => (
          <li key={i.name}><ComponentCard name={i.name} title={i.title} stage={i.stage} base={`/${i.kind}`} /></li>
        ))}
      </ul>
    </section>
  );
}

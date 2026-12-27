"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth, type BookmarkKind } from "@/components/auth/auth-provider";
import { DesignTile, type DesignCard } from "@/components/design/design-tile";
import { ComponentCard } from "@/components/site/component-card";
import { GroupHeading, PageHeader } from "@/components/site/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import type { ThemeId } from "@/lib/themes";

type Item = { name: string; title: string; owner: BookmarkKind; stage: "center" | "fill"; theme?: ThemeId };

const SECTIONS: { kind: BookmarkKind; title: string }[] = [
  { kind: "components", title: "Components" },
  { kind: "templates", title: "Templates" },
  { kind: "backgrounds", title: "Backgrounds" },
  { kind: "loaders", title: "Loaders" },
  { kind: "design", title: "Design systems" },
];

function Empty({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="relative isolate mt-8 flex min-h-[26rem] flex-col justify-end overflow-hidden rounded-2xl p-6 text-white sm:p-10">
      <Image src="/backgrounds/living/bouquet.webp" alt="" fill sizes="(min-width: 1600px) 1500px, 100vw" className="-z-20 object-cover" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
      <h2 className="text-2xl font-medium tracking-[-0.02em]">{title}</h2>
      <p className="mt-2 max-w-md text-pretty leading-relaxed text-white/85">{text}</p>
      <div className="mt-6">{children}</div>
    </div>
  );
}

/** Everything the signed in person has saved, grouped by kind. */
export function BookmarksView({ items, designs }: { items: Item[]; designs: DesignCard[] }) {
  const { user, loading, bookmarks, openSignIn, configured } = useAuth();
  const button = "inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-medium text-black transition-colors hover:bg-white/85";

  return (
    <>
      <PageHeader title="Saved" text={user && bookmarks.size ? `${bookmarks.size} ${bookmarks.size === 1 ? "thing" : "things"}, on every device you sign in to` : undefined} />
      {loading ? (
        <div className="mt-10 grid gap-x-5 gap-y-6 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Loading saved items">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i}><Skeleton className="aspect-[16/10] w-full rounded-xl" /><Skeleton className="mt-4 h-4 w-28" /></div>
          ))}
        </div>
      ) : !user ? (
        <Empty title="Sign in to see what you saved" text={configured ? "Tap the bookmark on anything you like and it waits for you here." : "Sign in is not set up yet. Add your Supabase keys to enable it."}>
          <button type="button" onClick={() => openSignIn()} className={button}>Sign in</button>
        </Empty>
      ) : bookmarks.size === 0 ? (
        <Empty title="Nothing saved yet" text="Tap the bookmark on any component, template, background, loader or design system.">
          <Link href="/components" className={button}>Browse components</Link>
        </Empty>
      ) : (
        SECTIONS.map(({ kind, title }) => {
          const list = items.filter((i) => i.owner === kind && bookmarks.has(`${kind}:${i.name}`));
          const brands = kind === "design" ? designs.filter((d) => bookmarks.has(`design:${d.slug}`)) : [];
          const n = list.length + brands.length;
          if (!n) return null;
          return (
            <section key={kind} className="mt-12">
              <GroupHeading title={title} aside={n} />
              <ul className="grid grid-cols-2 gap-x-5 gap-y-5 md:grid-cols-3 xl:grid-cols-4">
                {list.map((i) => <li key={i.name}><ComponentCard name={i.name} title={i.title} stage={i.stage} theme={i.theme} base={`/${kind}`} /></li>)}
                {brands.map((d) => <li key={d.slug}><DesignTile card={d} /></li>)}
              </ul>
            </section>
          );
        })
      )}
    </>
  );
}

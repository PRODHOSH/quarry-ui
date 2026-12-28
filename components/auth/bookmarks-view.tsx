"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import { useAuth, type BookmarkKind } from "@/components/auth/auth-provider";
import { DesignTile, type DesignCard } from "@/components/design/design-tile";
import { ComponentCard } from "@/components/site/component-card";
import { PictureCard } from "@/components/site/picture-card";
import { GroupHeading, PageHeader } from "@/components/site/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import type { ThemeId } from "@/lib/themes";

type Item = { name: string; title: string; owner: BookmarkKind; stage: "center" | "fill"; theme?: ThemeId };

const MAIN = "inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-85", OTHER = "inline-flex h-11 items-center rounded-xl bg-accent px-5 text-sm font-medium transition-colors hover:bg-secondary";

const SECTIONS: { kind: BookmarkKind; title: string }[] = [
  { kind: "components", title: "Components" },
  { kind: "templates", title: "Templates" },
  { kind: "backgrounds", title: "Backgrounds" },
  { kind: "loaders", title: "Loaders" },
  { kind: "design", title: "Brand styles" },
];

/** Everything somebody saved, grouped by kind. Without an account the list lives in the browser. */
export function BookmarksView({ items, designs }: { items: Item[]; designs: DesignCard[] }) {
  const { user, loading, bookmarks, openSignIn } = useAuth();

  return (
    <>
      <PageHeader title="Saved" text={!bookmarks.size ? "The things you like, in one place." : user ? "On every device you sign in to." : "Kept in this browser."} />
      {loading ? (
        <div className="mt-10 grid gap-x-5 gap-y-6 sm:grid-cols-2 xl:grid-cols-4" role="status" aria-label="Loading saved items">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i}><Skeleton className="aspect-[16/10] w-full rounded-xl" /><Skeleton className="mt-4 h-4 w-28" /></div>
          ))}
        </div>
      ) : bookmarks.size === 0 ? (
        <PictureCard picture="/backgrounds/living/bouquet.webp" className="mt-8">
          <h2 className="text-balance text-2xl font-medium tracking-[-0.02em]">Nothing saved yet</h2>
          <p className="mt-2.5 max-w-md text-pretty leading-relaxed text-muted-foreground">Press the bookmark <Bookmark aria-label="icon" className="mx-0.5 inline size-4 align-[-0.15em] text-foreground" /> on anything you like and it waits for you here.{!user && " You do not need an account. Sign in only if you want your list on every device."}</p>
          <div className="mt-7 flex flex-wrap gap-2">
            <Link href="/components" className={MAIN}>Browse components</Link>
            {user ? <Link href="/templates" className={OTHER}>See templates</Link> : <button type="button" onClick={() => openSignIn()} className={OTHER}>Sign in</button>}
          </div>
        </PictureCard>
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
      {!loading && !user && bookmarks.size > 0 && (
        <PictureCard picture="/backgrounds/living/bouquet.webp" className="mt-16">
          <h2 className="text-balance text-2xl font-medium tracking-[-0.02em]">Take your list with you</h2>
          <p className="mt-2.5 max-w-md text-pretty leading-relaxed text-muted-foreground">These are kept in this browser only. Sign in and they move to your account, ready on your phone and your other computer.</p>
          <div className="mt-7"><button type="button" onClick={() => openSignIn()} className={MAIN}>Sign in</button></div>
        </PictureCard>
      )}
    </>
  );
}

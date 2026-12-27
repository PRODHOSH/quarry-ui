import Link from "next/link";
import type { ReactNode } from "react";
import { DesignTile } from "@/components/design/design-tile";
import { AskDemo } from "@/components/home/ask";
import { Cinema } from "@/components/home/cinema";
import { HomeHero } from "@/components/home/hero";
import { SavedStrip } from "@/components/home/saved-strip";
import { ComponentCard } from "@/components/site/component-card";
import { ComponentThumb } from "@/components/site/component-thumb";
import { GroupHeading } from "@/components/site/page-header";
import { getDesignCards } from "@/lib/design";
import { getItem, getItems, getKinds, ownerOf } from "@/lib/registry";
import { cn } from "@/lib/utils";

const NEW = ["lock-code", "ridge-clock", "wall-calendar", "paper-shredder", "tape-measure"];
const FAVOURITES = ["record-crate", "map-menu", "not-found-stone", "zip-reveal", "clothesline", "sticker-sheet"];
const REELS: [string, string][] = [["the-long-dusk", "A hotel by the sea"], ["long-pour", "A café"], ["nila-raman", "A student portfolio"], ["foldaway", "Small group trips"], ["ninebore", "A machine shop"], ["halfpast", "An event company"], ["flockdesk", "A software startup"], ["sundial-house", "New homes"]];
/** The component that stands for each kind. */
const FACES: Record<string, string> = { heroes: "night-watch-hero", type: "balloon-type", navigation: "string-nav", cards: "lenticular-card", scroll: "service-path", interactions: "pull-cord", forms: "letter-form", footers: "whale-footer", "not-found": "not-found-contour" };
const WALL = ["alpine-chapel", "dark-bouquet", "blossom-lake", "steel-ribbon", "petal-light", "firefly-valley"];
const LOADERS = ["newtons-cradle", "helix-loader", "morphing-shapes", "cardio-loader", "metronome-loader", "grid-matrix"];
const BRANDS = ["stripe", "vercel", "linear", "notion", "claude", "airbnb", "ferrari", "figma", "supabase", "raycast", "framer", "uber"];

const pick = (names: string[]) => names.map((n) => getItem(n)).filter((i): i is NonNullable<typeof i> => !!i);

function Row({ title, text, href, link, children }: { title: string; text: string; href: string; link: string; children: ReactNode }) {
  return (
    <section className="mt-20">
      <GroupHeading title={title} text={text} aside={<Link href={href} className="underline-offset-4 transition-colors hover:text-foreground hover:underline">{link}</Link>} />
      {children}
    </section>
  );
}

/** The home page. Each part has the shape that suits what it shows. */
export function HomeDashboard() {
  const all = getItems();
  const count = (o: string) => all.filter((i) => ownerOf(i) === o).length;
  const cards = getDesignCards();
  const brands = BRANDS.map((s) => cards.find((d) => d.slug === s)).filter((d): d is NonNullable<typeof d> => !!d);

  return (
    <div className="-mt-3 lg:-mt-5">
      <HomeHero />
      <SavedStrip items={all.map((i) => ({ name: i.name, title: i.title, kind: ownerOf(i), stage: i.meta.stage }))} />

      <Row title="Templates" text="Whole websites you install, rewrite and put online" href="/templates" link={`All ${count("templates")} templates`}>
        <Cinema reels={REELS.flatMap(([name, trade]) => { const t = getItem(name); return t ? [{ name, title: t.title, trade }] : []; })} />
      </Row>

      <Row title="New and noteworthy" text="Eight new pieces for jobs every site has, like picking a date or typing a code" href="/components" link={`All ${count("components")} components`}>
        <ul className="grid gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
          {pick(NEW).map((item, i) => (
            <li key={item.name} className={cn(i === 0 && "sm:col-span-2 sm:row-span-2")}>
              <ComponentCard name={item.name} title={item.title} stage={item.meta.stage} theme={item.meta.theme} base={`/${ownerOf(item)}`} tall={i === 0} />
            </li>
          ))}
        </ul>
      </Row>

      <Row title="Find what you need" text="Every component, sorted by the job it does" href="/components" link="See them all">
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5 lg:grid-cols-4">
          {getKinds("components").map((kind, i) => {
            const face = getItem(FACES[kind.id] ?? "") ?? kind.items[0];
            return (
              <li key={kind.id} className={cn("group relative flex flex-col", i === 0 && "col-span-2 lg:row-span-2")}>
                <div className="grow overflow-hidden rounded-xl border transition-colors duration-200 group-hover:border-foreground/35">
                  <ComponentThumb name={face.name} stage={face.meta.stage} theme={face.meta.theme} className={i === 0 ? "h-full" : undefined} />
                </div>
                <div className="mt-2 flex min-h-7 items-baseline justify-between gap-3">
                  <Link href={`/components/${kind.id}`} className="truncate font-medium underline-offset-4 after:absolute after:inset-0 after:rounded-xl group-hover:underline">{kind.title}</Link>
                  <span className="text-sm tabular-nums text-muted-foreground">{kind.items.length}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </Row>

      <Row title="Ask for it by name" text="Connect your AI tool once and it can search, read and install everything here" href="/docs/mcp" link="Set it up">
        <AskDemo />
      </Row>

      <Row title="Backgrounds" text="Paintings, chrome and light that move behind your words" href="/backgrounds" link={`All ${count("backgrounds")} backgrounds`}>
        <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 scrollbar-none sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-6 lg:px-0">
          {WALL.map((name) => (
            <li key={name} className="w-44 shrink-0 snap-start lg:w-auto">
              <Link href={`/backgrounds/${name}`} className="group relative block aspect-[3/5] overflow-hidden rounded-xl border transition-colors hover:border-foreground/35">
                <ComponentThumb name={name} stage="fill" className="absolute inset-0 aspect-auto" />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3.5 pb-3 pt-14 text-sm font-medium text-white">{getItem(name)?.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Row>

      <Row title="Favourites" text="The ones we would install first" href="/components" link="Browse components">
        <ul className="grid gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {pick(FAVOURITES).map((item) => (
            <li key={item.name}><ComponentCard name={item.name} title={item.title} stage={item.meta.stage} theme={item.meta.theme} /></li>
          ))}
        </ul>
      </Row>

      <Row title="Design systems" text="Written briefs of well known brands, for your AI tool to follow" href="/design" link={`All ${cards.length} design systems`}>
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
          {brands.map((d) => <li key={d.slug}><DesignTile card={d} compact /></li>)}
        </ul>
      </Row>

      <Row title="Loaders" text="Something to look at while it loads" href="/loaders" link={`All ${count("loaders")} loaders`}>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
          {pick(LOADERS).map((item) => (
            <li key={item.name}><ComponentCard name={item.name} title={item.title} stage={item.meta.stage} theme={item.meta.theme} base="/loaders" /></li>
          ))}
        </ul>
      </Row>
    </div>
  );
}

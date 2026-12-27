import Link from "next/link";
import type { ReactNode } from "react";
import { DesignTile } from "@/components/design/design-tile";
import { HomeHero } from "@/components/home/hero";
import { SavedStrip } from "@/components/home/saved-strip";
import { AGENT_ICONS } from "@/components/site/agent-icons";
import { ComponentCard } from "@/components/site/component-card";
import { ComponentThumb } from "@/components/site/component-thumb";
import { CopyButton } from "@/components/site/copy-button";
import { GroupHeading } from "@/components/site/page-header";
import { getDesignCards } from "@/lib/design";
import { getItem, getItems, getKinds, ownerOf } from "@/lib/registry";
import { NAMESPACE_SETUP } from "@/lib/site";
import { cn } from "@/lib/utils";

const NEW = ["lock-code", "ridge-clock", "wall-calendar", "paper-shredder", "tape-measure"];
const ASKS = ["Add the lock code from @quarry to my login page", "Find a footer with water in it from @quarry", "What does @quarry have for picking dates?"];
const FAVOURITES = ["record-crate", "map-menu", "not-found-stone", "zip-reveal", "clothesline", "sticker-sheet"];
const TEMPLATES: [string, string][] = [["corvelle", "Night train, scroll film"], ["ondee", "Hair salon, scroll film"], ["tizzone", "Pizzeria, scroll film"], ["aperta", "Clinic, scroll film"]];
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
        <ul className="grid grid-cols-2 gap-x-5 sm:grid-cols-3 lg:grid-cols-4">
          {getKinds("components").map((p) => (
            <li key={p.id} className="border-t">
              <Link href={`/components/${p.id}`} className="group flex items-baseline justify-between gap-3 py-3.5">
                <span className="font-medium underline-offset-4 group-hover:underline">{p.title}</span>
                <span className="text-sm tabular-nums text-muted-foreground">{p.items.length}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Row>

      <Row title="Ask for it by name" text="Connect your AI tool once and it can search, read and install everything here" href="/docs/mcp" link="Set it up">
        <div className="grid overflow-hidden rounded-2xl border lg:grid-cols-[1.15fr_1fr]">
          <ul className="divide-y">
            {ASKS.map((ask) => (
              <li key={ask} className="flex items-center justify-between gap-4 py-4 pl-5 pr-3 sm:pl-6">
                <span className="text-pretty text-base sm:text-lg">{ask}</span>
                <CopyButton value={ask} />
              </li>
            ))}
          </ul>
          <div className="flex min-w-0 flex-col justify-between gap-6 border-t bg-card p-5 sm:p-6 lg:border-l lg:border-t-0">
            <div className="flex items-start justify-between gap-3">
              <pre className="min-w-0 whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-card-foreground"><code>{NAMESPACE_SETUP}</code></pre>
              <CopyButton value={NAMESPACE_SETUP} className="-mr-1 -mt-1" />
            </div>
            <ul className="flex items-center gap-5 text-muted-foreground">
              {(["claude-code", "cursor", "codex", "v0"] as const).map((a) => <li key={a}>{AGENT_ICONS[a]("size-5")}</li>)}
              <li className="text-sm">and anything that speaks MCP</li>
            </ul>
          </div>
        </div>
      </Row>

      <Row title="Templates" text="Whole websites you install, rewrite and put online" href="/templates" link={`All ${count("templates")} templates`}>
        <ul className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
          {TEMPLATES.map(([name, note]) => {
            const t = getItem(name);
            return t && <li key={name}><ComponentCard name={name} title={t.title} note={note} stage="fill" base="/templates" /></li>;
          })}
        </ul>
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

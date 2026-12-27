import Link from "next/link";
import type { ReactNode } from "react";
import { DesignTile } from "@/components/design/design-tile";
import { AskDemo } from "@/components/home/ask";
import { Cinema } from "@/components/home/cinema";
import { HomeHero } from "@/components/home/hero";
import { SavedStrip } from "@/components/home/saved-strip";
import { ComponentThumb } from "@/components/site/component-thumb";
import { Gallery } from "@/components/site/gallery";
import { entriesOf, kindLabel } from "@/components/site/listing";
import { GroupHeading } from "@/components/site/page-header";
import { getDesignCards } from "@/lib/design";
import { getItem, getItems, getKinds, ownerOf } from "@/lib/registry";
import { cn } from "@/lib/utils";

/** The order of the wall on the home page. Everything else follows in the recommended order. */
const FIRST = ["clothesline", "the-long-dusk", "zip-reveal", "chrome-silk", "map-menu", "nila-raman", "balloon-type", "lighthouse-footer", "ring-caustic", "stitch-type", "foldaway", "image-trail", "pool-footer", "contact-sheet", "not-found-stone", "alpine-footer", "ninebore", "liquid-chrome", "harvest-footer", "record-crate"];
const REELS = ["long-pour", "the-long-dusk", "nila-raman", "foldaway", "ninebore", "halfpast", "oyane", "sundial-house", "flockdesk", "grunthaus", "corvelle", "field-day", "studio-hessian", "tizzone", "tickle", "ines-varga", "proofwell", "ondee", "aperta", "mintwell"];
/** The component that stands for each kind. */
const FACES: Record<string, string> = { heroes: "night-watch-hero", type: "balloon-type", navigation: "string-nav", cards: "lenticular-card", scroll: "service-path", interactions: "pull-cord", forms: "letter-form", footers: "whale-footer", "not-found": "not-found-contour" };
const BRANDS = ["stripe", "vercel", "linear", "notion", "claude", "airbnb", "ferrari", "figma", "supabase", "raycast", "framer", "uber"];

function Row({ title, text, href, link, children }: { title: string; text: string; href?: string; link?: string; children: ReactNode }) {
  return (
    <section className="mt-20">
      <GroupHeading title={title} text={text} aside={href && <Link href={href} className="underline-offset-4 transition-colors hover:text-foreground hover:underline">{link}</Link>} />
      {children}
    </section>
  );
}

/** The home page. Each part has the shape that suits what it shows. */
export function HomeDashboard() {
  const all = getItems();
  const count = (o: string) => all.filter((i) => ownerOf(i) === o).length;
  const cards = getDesignCards();
  const every = (["components", "templates", "backgrounds", "loaders"] as const).map((o) => entriesOf(o));
  // Taking turns keeps the wall mixed all the way down.
  const mixed = Array.from({ length: Math.max(...every.map((e) => e.length)) }, (_, i) => every.flatMap((e) => (e[i] ? [e[i]] : []))).flat();
  const wall = [...FIRST.flatMap((n) => mixed.filter((e) => e.name === n)), ...mixed.filter((e) => !FIRST.includes(e.name))];
  const brands = BRANDS.map((s) => cards.find((d) => d.slug === s)).filter((d): d is NonNullable<typeof d> => !!d);

  return (
    <div className="-mt-3 lg:-mt-5">
      <HomeHero />
      <SavedStrip items={all.map((i) => ({ name: i.name, title: i.title, kind: ownerOf(i), stage: i.meta.stage }))} />

      <Row title="Templates" text="Whole websites you install, rewrite and put online" href="/templates" link={`All ${count("templates")} templates`}>
        <Cinema reels={REELS.flatMap((name) => { const t = getItem(name); return t ? [{ name, title: t.title, trade: kindLabel(t, "templates") }] : []; })} />
      </Row>

      <Row title="The best of the library" text="Our favourites first. Filter it, sort it, or point at a card and copy its command">
        <Gallery entries={wall} one="piece" many="pieces" step={14} lead tabs={[{ id: "templates", title: "Templates" }, { id: "components", title: "Components" }, { id: "backgrounds", title: "Backgrounds" }, { id: "loaders", title: "Loaders" }]} />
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

      <Row title="Design systems" text="Written briefs of well known brands, for your AI tool to follow" href="/design" link={`All ${cards.length} design systems`}>
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
          {brands.map((d) => <li key={d.slug}><DesignTile card={d} compact /></li>)}
        </ul>
      </Row>

      <Row title="No account needed" text="Quarry UI is a free library of React components, website templates, backgrounds and loaders. Browse, copy and install all of it without signing in">
        <p className="max-w-[44rem] leading-relaxed text-muted-foreground">
          Sign in with Google or GitHub only if you want to save items and copy prompts without a limit. We ask for your name, email address and profile picture to make your account and show you that you are signed in, and for nothing else. We never sell it or use it for ads. The <Link href="/privacy" className="text-foreground underline underline-offset-4">Privacy Policy</Link> says exactly what is stored and how to delete it.
        </p>
      </Row>
    </div>
  );
}

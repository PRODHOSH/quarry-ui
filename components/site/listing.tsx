import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ComponentCard } from "@/components/site/component-card";
import { KindTabs } from "@/components/site/kind-tabs";
import { GroupHeading, PageHeader } from "@/components/site/page-header";
import { PreviewToggle } from "@/components/site/preview-toggle";
import type { KindGroup } from "@/lib/kinds";
import { getKinds, itemsOf, type Owner, type RegistryItem } from "@/lib/registry";
import { cn } from "@/lib/utils";

const COPY: Record<Owner, { title: string; all: string; text: string }> = {
  components: { title: "Components", all: "All components", text: "Each one is a single file that you copy into your project and change as you like. Everything you see here is a recording of the real thing being used." },
  templates: { title: "Templates", all: "All templates", text: "Whole websites and apps. Install one, change the words and pictures, and put it online." },
  backgrounds: { title: "Backgrounds", all: "All backgrounds", text: "Moving scenes for a hero or a whole page. They answer to the pointer, rest when they are off screen and stay still for people who ask for less motion." },
  loaders: { title: "Loaders", all: "All loaders", text: "Small loading motions for buttons, lists and whole screens. One file each, in your own text colour. These are running, not filmed." },
};

const GRID: Record<Owner, string> = {
  components: "gap-x-5 gap-y-6 sm:grid-cols-2 2xl:grid-cols-3",
  templates: "gap-x-6 gap-y-8 md:grid-cols-2",
  backgrounds: "gap-x-5 gap-y-6 sm:grid-cols-2 2xl:grid-cols-3",
  loaders: "grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-5 sm:gap-y-6 md:grid-cols-3 2xl:grid-cols-4",
};

function Cards({ owner, items, first = false }: { owner: Owner; items: RegistryItem[]; first?: boolean }) {
  return (
    <ul className={cn("grid", GRID[owner])}>
      {items.map((i, n) => (
        <li key={i.name} className="min-w-0">
          <ComponentCard name={i.name} title={i.title} note={owner === "templates" ? i.description : undefined} stage={i.meta.stage} theme={i.meta.theme} base={`/${owner}`} priority={first && n < 2} />
        </li>
      ))}
    </ul>
  );
}

/** /components, /templates, /backgrounds and /loaders: everything in the section, kind by kind. */
export function SectionListing({ owner, children }: { owner: Owner; children?: ReactNode }) {
  const kinds = getKinds(owner), copy = COPY[owner];
  return (
    <>
      <PageHeader title={copy.title} text={copy.text}><PreviewToggle /></PageHeader>
      {kinds.length > 0 && <KindTabs base={`/${owner}`} all="All" kinds={kinds} />}
      {children}
      {kinds.length === 0 && <div className="mt-10"><Cards owner={owner} items={itemsOf(owner)} first /></div>}
      {kinds.map((k, n) => (
        <section key={k.id} aria-labelledby={k.id} className={n ? "mt-16" : "mt-8 lg:mt-10"}>
          <GroupHeading id={k.id} title={<Link href={`/${owner}/${k.id}`} className="underline-offset-4 hover:underline">{k.title}</Link>} text={k.text} aside={k.items.length} />
          <Cards owner={owner} items={k.items} first={n === 0} />
        </section>
      ))}
    </>
  );
}

/** One kind on a page of its own, such as /components/footers, with the way to the next kind at the end. */
export function KindListing({ owner, kind }: { owner: Owner; kind: KindGroup }) {
  const kinds = getKinds(owner), next = kinds[(kinds.findIndex((k) => k.id === kind.id) + 1) % kinds.length];
  return (
    <>
      <PageHeader title={kind.title} text={kind.text}><PreviewToggle /></PageHeader>
      <KindTabs base={`/${owner}`} all="All" kinds={kinds} here={kind.id} />
      <div className="mt-8 lg:mt-10"><Cards owner={owner} items={kind.items} first /></div>
      {next.id !== kind.id && <NextKind href={`/${owner}/${next.id}`} title={next.title} text={next.text} />}
    </>
  );
}

export function NextKind({ href, title, text }: { href: string; title: string; text?: string }) {
  return (
    <Link href={href} className="group mt-16 flex items-center justify-between gap-6 border-t pt-6">
      <span>
        <span className="block text-sm text-muted-foreground">Next</span>
        <span className="mt-1 block text-xl font-medium tracking-[-0.01em]">{title}</span>
        {text && <span className="mt-1 block text-sm text-muted-foreground">{text}</span>}
      </span>
      <ArrowRight aria-hidden className="size-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
    </Link>
  );
}

/** The parts every [slug] route of a section shares. */
export const kindOfSlug = (owner: Owner, slug: string) => getKinds(owner).find((k) => k.id === slug);
export const slugsOf = (owner: Owner) => [...getKinds(owner).map((k) => k.id), ...itemsOf(owner).map((i) => i.name)].map((slug) => ({ slug }));

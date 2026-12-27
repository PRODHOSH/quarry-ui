import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Gallery } from "@/components/site/gallery";
import { KindTabs } from "@/components/site/kind-tabs";
import { PageHeader } from "@/components/site/page-header";
import type { KindGroup } from "@/lib/kinds";
import { byBest, toEntry } from "@/lib/rank";
import { getKinds, itemsOf, type Owner, type RegistryItem } from "@/lib/registry";

const COPY: Record<Owner, { title: string; one: string; many: string; text: string }> = {
  components: { title: "Components", one: "component", many: "components", text: "Each one is a single file that you copy into your project and change as you like." },
  templates: { title: "Templates", one: "template", many: "templates", text: "Whole sites and apps. Install one, change the words and pictures, and put it online." },
  backgrounds: { title: "Backgrounds", one: "background", many: "backgrounds", text: "Moving scenes for a hero or a whole page. They answer to the pointer and rest when nobody is looking." },
  loaders: { title: "Loaders", one: "loader", many: "loaders", text: "Small motions for buttons, lists and whole screens, in your own text colour." },
};

/** What a card says under its name: the trade of a template, the kind of anything else. */
export const kindLabel = (i: RegistryItem, owner: Owner, kind?: string) => (owner === "templates" ? (i.meta.tags?.includes("Landing page") ? i.meta.tags.at(-1)! : "App") : kind ?? (owner === "loaders" ? "Loader" : ""));

export function entriesOf(owner: Owner, only?: KindGroup) {
  const kindOf = new Map(getKinds(owner).flatMap((k) => k.items.map((i) => [i.name, k.title] as const)));
  return byBest(only ? only.items : itemsOf(owner)).map((i) => toEntry(i, owner, kindLabel(i, owner, only ? undefined : kindOf.get(i.name))));
}

/** /components, /templates, /backgrounds and /loaders: everything in the section on one wall. */
export function SectionListing({ owner, children }: { owner: Owner; children?: ReactNode }) {
  const kinds = getKinds(owner), copy = COPY[owner];
  return (
    <>
      <PageHeader title={copy.title} text={copy.text} />
      {kinds.length > 0 && <KindTabs base={`/${owner}`} all="All" kinds={kinds} />}
      {children}
      <div className="mt-4"><Gallery entries={entriesOf(owner)} one={copy.one} many={copy.many} wide={owner === "templates"} /></div>
    </>
  );
}

/** One kind on a page of its own, such as /components/footers, with the way to the next kind at the end. */
export function KindListing({ owner, kind }: { owner: Owner; kind: KindGroup }) {
  const kinds = getKinds(owner), next = kinds[(kinds.findIndex((k) => k.id === kind.id) + 1) % kinds.length], copy = COPY[owner];
  return (
    <>
      <PageHeader title={kind.title} text={kind.text} />
      <KindTabs base={`/${owner}`} all="All" kinds={kinds} here={kind.id} />
      <div className="mt-4"><Gallery entries={entriesOf(owner, kind)} one={copy.one} many={copy.many} wide={owner === "templates"} /></div>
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

import type { Metadata } from "next";
import Link from "next/link";
import { DesignTile } from "@/components/design/design-tile";
import { GroupHeading, PageHeader } from "@/components/site/page-header";
import { CATEGORY_ORDER, getDesignCards } from "@/lib/design";

export const metadata: Metadata = {
  title: "Design systems",
  description: "DESIGN.md files for well known brands. Drop one in your project and ask your AI agent to build in that design language.",
};

export default function DesignPage() {
  const cards = getDesignCards();
  const groups = CATEGORY_ORDER.map((title) => ({ title, id: title.toLowerCase().replace(/[^a-z]+/g, "-"), cards: cards.filter((c) => c.category === title) })).filter((g) => g.cards.length);

  return (
    <>
      <PageHeader
        title="Design systems"
        text={<>How {cards.length} well known brands use colour, type and space, written down. Save one as <code className="font-mono text-[0.9em] text-foreground">DESIGN.md</code> in your project and ask your AI tool to follow it. <Link href="/docs/design-systems" className="text-foreground underline underline-offset-4">How it works</Link></>}
      />
      {groups.map((g) => (
        <section key={g.id} aria-labelledby={g.id} className="mt-12">
          <GroupHeading id={g.id} title={g.title} aside={g.cards.length} />
          <ul className="grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {g.cards.map((c) => <li key={c.slug}><DesignTile card={c} /></li>)}
          </ul>
        </section>
      ))}
    </>
  );
}

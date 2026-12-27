import type { Metadata } from "next";
import Link from "next/link";
import { DesignGrid } from "@/components/design/design-tile";
import { KindTabs } from "@/components/site/kind-tabs";
import { GroupHeading, PageHeader } from "@/components/site/page-header";
import { getDesignCards, getDesignGroups } from "@/lib/design";

export const metadata: Metadata = {
  title: "Design systems",
  description: "DESIGN.md files for well known brands. Drop one in your project and ask your AI agent to build in that design language.",
};

const LEAD = <>How well known brands use colour, type and space, written down. Save one as <code className="font-mono text-[0.9em] text-foreground">DESIGN.md</code> in your project and ask your AI tool to follow it. <Link href="/docs/design-systems" className="text-foreground underline underline-offset-4">How it works</Link></>;

export default function DesignPage() {
  const cards = getDesignCards(), groups = getDesignGroups();

  return (
    <>
      <PageHeader title="Design systems" text={LEAD} />
      <KindTabs base="/design" all="All" kinds={groups} />
      {groups.map((g, n) => (
        <section key={g.id} aria-labelledby={g.id} className={n ? "mt-14" : "mt-8 lg:mt-10"}>
          <GroupHeading id={g.id} title={<Link href={`/design/${g.id}`} className="underline-offset-4 hover:underline">{g.title}</Link>} aside={g.brands.length} />
          <DesignGrid cards={cards.filter((c) => c.category === g.title)} />
        </section>
      ))}
    </>
  );
}

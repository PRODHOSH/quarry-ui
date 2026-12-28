import type { Metadata } from "next";
import Link from "next/link";
import { DesignGrid } from "@/components/design/design-tile";
import { JsonLd } from "@/components/site/json-ld";
import { KindTabs } from "@/components/site/kind-tabs";
import { GroupHeading, PageHeader } from "@/components/site/page-header";
import { getDesignCards, getDesignGroups } from "@/lib/design";
import { seo } from "@/lib/pages";

export const metadata: Metadata = seo("/design");

const LEAD = <>Want your site to look as considered as Stripe or Spotify? Give your AI tool the rules those brands follow. <Link href="/docs/design-systems" className="text-foreground underline underline-offset-4">How it works</Link></>;
const STEPS = ["Pick a brand you like", "Copy its DESIGN.md into your project", "Ask your AI tool to follow it"];

export default function DesignPage() {
  const cards = getDesignCards(), groups = getDesignGroups();

  return (
    <>
      <JsonLd path="/design" />
      <PageHeader title="Brand styles" text={LEAD} />
      <ol className="mt-6 grid gap-x-8 gap-y-3 rounded-2xl bg-card px-5 py-4 text-[0.9375rem] md:grid-cols-3">
        {STEPS.map((s, i) => <li key={s} className="flex items-center gap-3"><span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-[0.8125rem] font-medium">{i + 1}</span>{s}</li>)}
      </ol>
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

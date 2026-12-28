import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { BookmarkButton } from "@/components/auth/bookmark-button";
import { CopyDesign } from "@/components/design/copy-button";
import { DesignGrid } from "@/components/design/design-tile";
import { Markdown, headingsOf } from "@/components/design/markdown";
import { Fold } from "@/components/design/fold";
import { Palette } from "@/components/design/palette";
import { Specimen } from "@/components/design/specimen";
import { JsonLd } from "@/components/site/json-ld";
import { KindTabs } from "@/components/site/kind-tabs";
import { NextKind } from "@/components/site/listing";
import { GroupHeading, PageHeader } from "@/components/site/page-header";
import { PageToc } from "@/components/site/page-toc";
import { getDesign, getDesignCards, getDesignGroups, getDesignIndex, groupColors } from "@/lib/design";
import { seo } from "@/lib/pages";

export const dynamicParams = false;
export function generateStaticParams() {
  return [...getDesignGroups().map((g) => ({ slug: g.id })), ...getDesignIndex().map((d) => ({ slug: d.slug }))];
}

export const generateMetadata = async ({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> => seo(`/design/${(await params).slug}`);

export default async function DesignDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const groups = getDesignGroups(), at = groups.findIndex((g) => g.id === slug);
  if (at >= 0) {
    const group = groups[at], next = groups[(at + 1) % groups.length];
    return (
      <>
        <JsonLd path={`/design/${slug}`} />
        <PageHeader title={group.title} text={`${group.brands.length} brand styles your AI tool can follow.`} />
        <KindTabs base="/design" all="All" kinds={groups} here={slug} />
        <div className="mt-8 lg:mt-10"><DesignGrid cards={getDesignCards().filter((c) => c.category === group.title)} /></div>
        <NextKind href={`/design/${next.id}`} title={next.title} />
      </>
    );
  }
  const d = getDesign(slug);
  if (!d) notFound();

  const toc = headingsOf(d.body).filter((h) => h.level === 2);

  return (
    <div className="w-full max-w-[76rem]">
      <JsonLd path={`/design/${slug}`} />
      <PageHeader title={d.name} text={d.tagline} before={<Link href={`/design/${groups.find((g) => g.title === d.category)?.id}`} className="tap mb-3 inline-block text-sm lg:hidden text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline">{d.category}</Link>}>
        <CopyDesign slug={d.slug} />
        <a href={`/design-md/${d.slug}.md`} download="DESIGN.md" className="inline-flex h-10 items-center gap-2 rounded-xl bg-card px-4 text-sm font-medium transition-colors hover:bg-accent max-sm:h-11">
          <Download className="size-4" /> Download
        </a>
        <BookmarkButton kind="design" slug={d.slug} variant="pill" />
      </PageHeader>
      <p className="mt-4 text-[0.9375rem] text-muted-foreground">Save the file as <code className="font-mono text-[0.875em] text-foreground">DESIGN.md</code> in your project, then tell your AI tool: “Build my page and follow DESIGN.md.”</p>

      {d.colors.length > 0 && <div className="mt-8"><Specimen d={d} /></div>}

      {d.colors.length > 0 && (
        <section aria-labelledby="palette" className="mt-14">
          <GroupHeading id="palette" title="Colours" text="Click one to copy it" aside={d.colors.length} />
          <Palette groups={groupColors(d.colors)} />
        </section>
      )}
      <section aria-labelledby="brief" className="mt-14">
        <GroupHeading id="brief" title="The whole file" text="What your AI tool reads" aside={`${Math.round(d.bytes / 1024)} KB`} />
        <Fold label="Read the whole file">
          <div className="flex gap-14">
            <Markdown source={d.body} className="min-w-0 max-w-3xl flex-1" />
            <PageToc items={toc} />
          </div>
        </Fold>
      </section>
    </div>
  );
}

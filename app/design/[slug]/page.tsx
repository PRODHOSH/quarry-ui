import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { BookmarkButton } from "@/components/auth/bookmark-button";
import { CopyDesign } from "@/components/design/copy-button";
import { DesignGrid } from "@/components/design/design-tile";
import { Markdown, headingsOf } from "@/components/design/markdown";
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
        <PageHeader title={group.title} text={`${group.brands.length} design systems you can hand to your AI tool.`} />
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
    <div className="mx-auto w-full max-w-[72rem]">
      <JsonLd path={`/design/${slug}`} />
      <PageHeader title={d.name} text={d.tagline} before={<Link href={`/design/${groups.find((g) => g.title === d.category)?.id}`} className="tap mb-3 inline-block text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline">{d.category}</Link>}>
        <BookmarkButton kind="design" slug={d.slug} variant="pill" />
        <a href={`/design-md/${d.slug}.md`} download="DESIGN.md" className="inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors hover:bg-muted">
          <Download className="size-4" /> Download
        </a>
        <CopyDesign slug={d.slug} />
      </PageHeader>

      {d.colors.length > 0 && <div className="mt-8"><Specimen d={d} /></div>}

      <div className="mt-14 flex gap-14">
        <div className="min-w-0 max-w-3xl flex-1">
          {d.colors.length > 0 && (
            <section aria-labelledby="palette" className="mb-10">
              <GroupHeading id="palette" title="Palette" text="Click a colour to copy it" aside={d.colors.length} />
              <Palette groups={groupColors(d.colors)} />
            </section>
          )}
          <GroupHeading id="brief" title="The full brief" text="What your AI tool reads" aside={`${Math.round(d.bytes / 1024)} KB`} />
          <Markdown source={d.body} />
        </div>
        <PageToc items={[...(d.colors.length ? [{ id: "palette", text: "Palette" }] : []), ...toc]} />
      </div>
    </div>
  );
}

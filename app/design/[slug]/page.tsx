import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { BookmarkButton } from "@/components/auth/bookmark-button";
import { CopyDesign } from "@/components/design/copy-button";
import { Markdown, headingsOf } from "@/components/design/markdown";
import { Palette } from "@/components/design/palette";
import { Specimen } from "@/components/design/specimen";
import { GroupHeading, PageHeader } from "@/components/site/page-header";
import { PageToc } from "@/components/site/page-toc";
import { getDesign, getDesignIndex, groupColors } from "@/lib/design";

export function generateStaticParams() {
  return getDesignIndex().map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const d = getDesign(slug);
  return d ? { title: `${d.name} design system`, description: d.tagline } : {};
}

export default async function DesignDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = getDesign(slug);
  if (!d) notFound();

  const toc = headingsOf(d.body).filter((h) => h.level === 2);

  return (
    <div className="mx-auto w-full max-w-[72rem]">
      <PageHeader title={d.name} text={d.tagline}>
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

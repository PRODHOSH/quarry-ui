import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { DocBlocks, slugify } from "@/components/docs/blocks";
import { PageHeader } from "@/components/site/page-header";
import { PageToc } from "@/components/site/page-toc";
import { DOC_GROUPS, getDocs, type Doc } from "@/lib/docs";

export function DocView({ doc }: { doc: Doc }) {
  // Pages outside the sidebar only lead back to the guide that links to them.
  const listed = getDocs().filter((d) => (DOC_GROUPS as readonly string[]).includes(d.group)), i = listed.findIndex((d) => d.slug === doc.slug);
  const prev = i < 0 ? listed.find((d) => d.title === doc.group) : listed[i - 1], next = i < 0 ? undefined : listed[i + 1];
  const toc = doc.blocks.flatMap((b) => (b.t === "h3" ? [{ id: slugify(b.text), text: b.text }] : []));

  return (
    <div className="flex gap-14">
      <article className="min-w-0 max-w-[44rem] flex-1">
        <PageHeader title={doc.title} text={doc.lead} />
        <div className="mt-8">
          <DocBlocks blocks={doc.blocks} />
        </div>
        <nav aria-label="More pages" className="mt-14 flex justify-between gap-6 border-t pt-6 text-sm">
          {prev ? (
            <Link href={`/docs/${prev.slug}`} className="group flex items-center gap-2 py-1 text-muted-foreground transition-colors hover:text-foreground"><ArrowLeft className="size-4" /> {prev.title}</Link>
          ) : <span />}
          {next && (
            <Link href={`/docs/${next.slug}`} className="group flex items-center gap-2 py-1 text-right text-muted-foreground transition-colors hover:text-foreground">{next.title} <ArrowRight className="size-4" /></Link>
          )}
        </nav>
      </article>
      <PageToc items={toc} />
    </div>
  );
}

import type { ReactNode } from "react";
import { PageHeader } from "@/components/site/page-header";
import { PageToc } from "@/components/site/page-toc";

export type LegalSection = { title: string; body: ReactNode };

/** A clean reading layout for the legal pages: title, date, a short intro and numbered sections. */
export function LegalDoc({ title, updated, intro, sections }: { title: string; updated: string; intro: ReactNode; sections: LegalSection[] }) {
  const toc = sections.map((x, i) => ({ id: `s${i + 1}`, text: x.title }));
  return (
    <div className="flex max-w-[66rem] gap-14">
      <article className="min-w-0 max-w-[44rem] flex-1">
        <PageHeader title={title} />
        <p className="mt-3 text-sm text-muted-foreground">Last updated {updated}</p>
        <div className="mt-6 space-y-3 leading-relaxed text-muted-foreground">{intro}</div>
        {sections.map((s, i) => (
          <section key={s.title} id={`s${i + 1}`} className="mt-10 scroll-mt-24">
            <h2 className="text-xl font-medium tracking-[-0.01em]">{i + 1}. {s.title}</h2>
            <div className="mt-3 space-y-3 leading-relaxed text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4 [&_li]:pl-1 [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">{s.body}</div>
          </section>
        ))}
      </article>
      <PageToc items={toc} />
    </div>
  );
}

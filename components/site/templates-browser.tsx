"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { BookmarkButton } from "@/components/auth/bookmark-button";
import { TemplateThumb } from "@/components/site/template-thumb";
import { cn } from "@/lib/utils";

type T = { name: string; title: string; description: string; preview: string; tags: string[]; routes: number };

const FILTERS = [
  { id: "", label: "All", tag: null },
  { id: "Landing page", label: "Scroll websites", tag: "Landing page" },
  { id: "Application", label: "Apps", tag: "Application" },
];

/** The templates, two across so the pictures stay large. The filter lives in the address, so it can be shared. */
export function TemplatesBrowser({ templates }: { templates: T[] }) {
  const cat = useSearchParams().get("category") ?? "";
  const shown = templates.filter((t) => !cat || t.tags.includes(cat));

  return (
    <>
      <nav aria-label="Kind of template" className="mt-8 flex gap-1 border-b">
        {FILTERS.map((f) => (
          <Link
            key={f.id}
            href={f.id ? `/templates?category=${encodeURIComponent(f.id)}` : "/templates"}
            scroll={false}
            aria-current={cat === f.id ? "true" : undefined}
            className={cn("-mb-px border-b-2 px-3 pb-3 pt-2 text-sm transition-colors first:pl-0 first:ml-0", cat === f.id ? "border-foreground font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
          >
            {f.label}
          </Link>
        ))}
      </nav>
      <ul className="mt-8 grid gap-x-6 gap-y-10 md:grid-cols-2">
        {shown.map((t) => (
          <li key={t.name} className="group relative min-w-0">
            <TemplateThumb name={t.name} title={t.title} className="transition-colors duration-200 group-hover:border-foreground/35" />
            <div className="mt-3 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="font-medium">{t.title}</h2>
                <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{t.description}</p>
              </div>
              <div className="relative z-20 flex shrink-0 items-center">
                <BookmarkButton kind="templates" slug={t.name} variant="quiet" />
                <a href={t.preview} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1 rounded-full border px-3.5 text-sm transition-colors hover:border-foreground/35">
                  Open <ArrowUpRight className="size-3.5" />
                </a>
              </div>
            </div>
            <Link href={`/templates/${t.name}`} aria-label={`${t.title} details`} className="absolute inset-0 z-10 rounded-2xl" />
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="mt-10 text-sm text-muted-foreground">No templates of this kind yet. <Link href="/templates" className="text-foreground underline underline-offset-4">See all</Link></p>}
    </>
  );
}

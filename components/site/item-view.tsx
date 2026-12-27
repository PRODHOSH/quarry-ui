import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { ComponentCard } from "@/components/site/component-card";
import { CodeBlock } from "@/components/site/code-block";
import { CodeBrowser } from "@/components/site/code-browser";
import { InstallCommand } from "@/components/site/install-command";
import { PreviewStage } from "@/components/site/preview-stage";
import { SitePreview } from "@/components/site/site-preview";
import { BookmarkButton } from "@/components/auth/bookmark-button";
import { PromptMenu } from "@/components/site/prompt-menu";
import { kindLabel } from "@/components/site/listing";
import { FILMS } from "@/lib/kinds";
import { getFiles, getItem, getKindOf, getNeighbours, ownerOf, type Owner } from "@/lib/registry";
import { THEMES, themeCss } from "@/lib/themes";
import type { ReactNode } from "react";

const NAMES: Record<Owner, string> = { components: "Components", templates: "Templates", backgrounds: "Backgrounds", loaders: "Loaders" };

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-4 scroll-mt-20 text-xl font-medium tracking-[-0.01em]">{title}</h2>
      {children}
    </section>
  );
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-6 py-2.5">
      <dt className="shrink-0 text-muted-foreground">{name}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  );
}

/** Shared by /components/[slug] and /templates/[slug]. Sends a visitor to the right one. */
export async function ItemView({ slug, kind }: { slug: string; kind: Owner }) {
  const item = getItem(slug);
  if (!item) notFound();
  const owner = ownerOf(item);
  if (owner !== kind) redirect(`/${owner}/${slug}`);

  const isTemplate = owner === "templates";
  const files = getFiles(item).map((f) => ({ target: f.target.replace(/^registry\/quarry\//, "components/"), lines: f.code.trim().split("\n").length }));
  const { previous, next } = getNeighbours(item.name, owner);
  const theme = item.meta.theme ? THEMES[item.meta.theme] : undefined;
  const kindOf = getKindOf(item.name, owner);
  const place = kindOf ? kindOf.items.findIndex((i) => i.name === item.name) : 0;
  // The next few of the same kind, going round to the start.
  const alike = kindOf ? Array.from({ length: Math.min(4, kindOf.items.length - 1) }, (_, i) => kindOf.items[(place + i + 1) % kindOf.items.length]) : [];
  const step = "grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground";

  return (
    <article>
      <div className="-mt-2 mb-3 flex items-center justify-between gap-4">
        <nav aria-label="Breadcrumb" className="min-w-0 text-sm text-muted-foreground">
          <ol className="flex items-center gap-1">
            <li><Link href={`/${owner}`} className="-ml-1.5 rounded-md px-1.5 py-1.5 transition-colors hover:text-foreground">{NAMES[owner]}</Link></li>
            {kindOf && <li className="flex min-w-0 items-center gap-1"><ChevronRight aria-hidden className="size-3.5 shrink-0" /><Link href={`/${owner}/${kindOf.id}`} className="truncate rounded-md px-1.5 py-1.5 transition-colors hover:text-foreground">{kindOf.title}</Link></li>}
          </ol>
        </nav>
        <div className="flex">
          {previous && <Link href={`/${owner}/${previous.name}`} aria-label={`Previous: ${previous.title}`} title={previous.title} className={step}><ArrowLeft className="size-4" /></Link>}
          {next && <Link href={`/${owner}/${next.name}`} aria-label={`Next: ${next.title}`} title={next.title} className={step}><ArrowRight className="size-4" /></Link>}
        </div>
      </div>

      <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="text-balance text-[2rem] font-medium leading-[1.1] tracking-[-0.025em] sm:text-[2.5rem]">{item.title}</h1>
          <p className="mt-2.5 max-w-3xl text-pretty leading-relaxed text-muted-foreground">{item.description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <BookmarkButton kind={owner} slug={item.name} variant="pill" />
          <PromptMenu item={item} />
        </div>
      </header>

      <div className="mt-6">
        {isTemplate ? (
          <SitePreview name={item.name} title={item.title} src={item.meta.preview!} scenes={FILMS.includes(item.name) ? 6 : 0} />
        ) : (
          <PreviewStage name={item.name} stage={item.meta.stage} theme={item.meta.theme} wide={item.meta.wide} usage={item.docs} />
        )}
      </div>

      <div className="mt-12 grid gap-x-12 gap-y-12 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-14">
          <Section id="install" title="Add it to your project"><InstallCommand name={item.name} v0={!isTemplate} /></Section>

          {isTemplate ? (
            <Section id="inside" title="What you get"><p className="max-w-3xl whitespace-pre-line text-pretty leading-relaxed text-muted-foreground">{item.docs}</p></Section>
          ) : (
            <Section id="use" title="Use it"><CodeBlock code={item.docs} title="example.tsx" /></Section>
          )}

          <Section id="code" title={isTemplate ? "The code" : "The whole component"}><CodeBrowser name={item.name} files={files} /></Section>

          {theme && !isTemplate && (
            <Section id="theme" title="The colours in the preview">
              <p className="mb-4 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                The preview uses the {theme.name} preset with {theme.font.label}. The component reads your own shadcn colours, so you only need this if you want the exact look.
              </p>
              <details className="group">
                <summary className="inline-flex h-10 cursor-pointer list-none items-center gap-3 rounded-full border px-4 text-sm font-medium transition-colors hover:bg-muted [&::-webkit-details-marker]:hidden">
                  <span className="flex -space-x-1">{["background", "card", "muted", "primary"].map((k) => <span key={k} className="size-4 rounded-full border" style={{ background: theme.vars[`--${k}`] }} />)}</span>
                  <span className="group-open:hidden">Show the colours</span><span className="hidden group-open:inline">Hide the colours</span>
                </summary>
                <div className="mt-4"><CodeBlock code={themeCss(theme.id)} lang="css" title="globals.css" /></div>
              </details>
            </Section>
          )}
        </div>

        <aside aria-label="Details">
          <div className="xl:sticky xl:top-20">
            <h2 className="mb-1.5 text-xl font-medium tracking-[-0.01em] max-xl:sr-only">Details</h2>
            <dl className="divide-y text-sm max-xl:grid max-xl:gap-x-10 max-xl:divide-y-0 sm:max-xl:grid-cols-2">
              {isTemplate && <Fact name="Made for">{kindLabel(item, owner)}</Fact>}
              {kindOf && <Fact name="Kind"><Link href={`/${owner}/${kindOf.id}`} className="tap underline-offset-4 hover:underline">{kindOf.title}</Link></Fact>}
              <Fact name="Files">{files.length}</Fact>
              <Fact name="Lines of code">{files.reduce((n, f) => n + f.lines, 0).toLocaleString("en")}</Fact>
              <Fact name="Extra packages">{item.dependencies.length ? item.dependencies.map((d, i) => <span key={d}>{i > 0 && ", "}<a href={`https://www.npmjs.com/package/${d}`} target="_blank" rel="noreferrer" className="tap underline-offset-4 hover:underline">{d}</a></span>) : "None"}</Fact>
              <Fact name="Licence">MIT, free for client work</Fact>
            </dl>
            {isTemplate && item.meta.routes && item.meta.routes.length > 1 && (
              <div className="mt-6">
                <h3 className="text-sm font-medium">Pages</h3>
                <ul className="mt-2 text-sm">
                  {item.meta.routes.map((r) => {
                    const row = "flex items-center justify-between gap-3 py-1.5 font-mono text-[0.8125rem] text-muted-foreground";
                    return <li key={r}>{r.includes("[") ? <span className={row}>{r}</span> : <a href={`${item.meta.preview}${r === "/" ? "" : r}`} target="_blank" rel="noreferrer" className={`${row} transition-colors hover:text-foreground`}>{r}<ArrowUpRight aria-hidden className="size-3.5" /></a>}</li>;
                  })}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>

      {alike.length > 0 && kindOf && (
        <section aria-labelledby="more" className="mt-20 border-t pt-8">
          <div className="mb-5 flex items-baseline justify-between gap-6">
            <h2 id="more" className="text-xl font-medium tracking-[-0.01em]">More in {kindOf.title.toLowerCase()}</h2>
            <Link href={`/${owner}/${kindOf.id}`} className="tap shrink-0 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline">See all {kindOf.items.length}</Link>
          </div>
          <ul className={`grid gap-x-5 gap-y-7 sm:grid-cols-2 ${alike.length > 2 ? "xl:grid-cols-4" : ""}`}>
            {alike.map((i) => <li key={i.name} className="min-w-0"><ComponentCard name={i.name} title={i.title} note={isTemplate ? kindLabel(i, owner) : undefined} stage={i.meta.stage} theme={i.meta.theme} base={`/${owner}`} /></li>)}
          </ul>
        </section>
      )}
    </article>
  );
}

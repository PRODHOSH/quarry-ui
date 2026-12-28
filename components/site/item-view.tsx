import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { ComponentCard } from "@/components/site/component-card";
import { CodeBlock } from "@/components/site/code-block";
import { CodeBrowser } from "@/components/site/code-browser";
import { CopyPrompt, ShareButton } from "@/components/site/copy-prompt";
import { InstallCommand } from "@/components/site/install-command";
import { Example, SetupProvider } from "@/components/site/setup";
import { SiteBench, Workbench } from "@/components/site/workbench";
import { BookmarkButton } from "@/components/auth/bookmark-button";
import { kindLabel } from "@/components/site/listing";
import { FILMS } from "@/lib/kinds";
import { getFiles, getItem, getKindOf, getNeighbours, ownerOf, type Owner } from "@/lib/registry";
import { propsOf, type Prop } from "@/lib/props";
import { THEMES, themeCss } from "@/lib/themes";
import { asPage } from "@/lib/usage";
import type { ReactNode } from "react";

const NAMES: Record<Owner, string> = { components: "Components", templates: "Templates", backgrounds: "Backgrounds", loaders: "Loaders" };

function Section({ id, title, text, children }: { id: string; title: string; text?: ReactNode; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="scroll-mt-24 text-xl font-medium tracking-[-0.01em]">{title}</h2>
      {text && <p className="mt-1.5 max-w-3xl text-pretty leading-relaxed text-muted-foreground">{text}</p>}
      <div className="mt-4">{children}</div>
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

/** What the component takes. On a phone each one is a small card, because a table would not fit. */
function PropsList({ props }: { props: Prop[] }) {
  return (
    <ul className="divide-y overflow-hidden rounded-2xl bg-card text-[0.9375rem]">
      {props.map((p) => (
        <li key={p.name} className="grid gap-x-6 gap-y-1.5 px-5 py-4 md:grid-cols-[11rem_minmax(0,1fr)]">
          <p className="flex flex-wrap items-baseline gap-x-2 font-mono text-sm font-medium">{p.name}{p.required && <span className="font-sans text-xs font-normal text-muted-foreground">Required</span>}</p>
          <div className="min-w-0 space-y-1.5">
            {p.text && <p className="text-pretty leading-relaxed">{p.text}</p>}
            <p className="font-mono text-[0.8125rem] leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{p.type}{p.fallback && <span> = {p.fallback}</span>}</p>
          </div>
        </li>
      ))}
    </ul>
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
  // Some pieces load their pictures from this site until people host their own.
  const borrows = getFiles(item).some((f) => f.code.includes("https://quarryui.tech/"));
  const { previous, next } = getNeighbours(item.name, owner);
  const props = propsOf(item);
  const theme = item.meta.theme ? THEMES[item.meta.theme] : undefined;
  const kindOf = getKindOf(item.name, owner);
  const place = kindOf ? kindOf.items.findIndex((i) => i.name === item.name) : 0;
  // The next few of the same kind, going round to the start.
  const alike = kindOf ? Array.from({ length: Math.min(4, kindOf.items.length - 1) }, (_, i) => kindOf.items[(place + i + 1) % kindOf.items.length]) : [];
  const step = "grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground max-lg:size-11";

  const underline = "tap text-foreground underline underline-offset-4";

  return (
    <article>
      <SetupProvider name={item.name} usage={isTemplate ? "" : item.docs}>
      <div className="-mt-2 mb-2 flex items-center justify-between gap-4">
        <nav aria-label="Breadcrumb" className="min-w-0 text-sm text-muted-foreground">
          <ol className="flex items-center gap-1">
            <li><Link href={`/${owner}`} className="tap -ml-1.5 rounded-md px-1.5 py-1.5 transition-colors hover:text-foreground">{NAMES[owner]}</Link></li>
            {kindOf && <li className="flex min-w-0 items-center gap-1"><ChevronRight aria-hidden className="size-3.5 shrink-0" /><Link href={`/${owner}/${kindOf.id}`} className="tap truncate rounded-md px-1.5 py-1.5 transition-colors hover:text-foreground">{kindOf.title}</Link></li>}
          </ol>
        </nav>
        <div className="-mr-2 flex">
          {previous && <Link href={`/${owner}/${previous.name}`} aria-label={`Previous: ${previous.title}`} title={previous.title} className={step}><ArrowLeft className="size-4" /></Link>}
          {next && <Link href={`/${owner}/${next.name}`} aria-label={`Next: ${next.title}`} title={next.title} className={step}><ArrowRight className="size-4" /></Link>}
        </div>
      </div>

      <header className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between xl:gap-10">
        <div className="min-w-0">
          <h1 className="text-balance text-[2.125rem] font-medium leading-[1.08] tracking-[-0.03em] sm:text-[2.875rem]">{item.title}</h1>
          <p className="mt-2.5 max-w-[46rem] text-pretty leading-relaxed text-muted-foreground">{item.description}</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ShareButton title={item.title} />
          <BookmarkButton kind={owner} slug={item.name} variant="pill" />
          <CopyPrompt name={item.name} title={item.title} owner={owner} />
        </div>
      </header>

      <div className="mt-6">
        {isTemplate ? <SiteBench name={item.name} title={item.title} src={item.meta.preview!} scenes={FILMS.includes(item.name) ? 6 : 0} /> : <Workbench owner={owner} item={{ name: item.name, title: item.title, stage: item.meta.stage, theme: item.meta.theme, wide: item.meta.wide }} />}
      </div>

      <div className="mt-14 grid gap-x-12 gap-y-12 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-14">
          <Section id="install" title="Add it to your project" text={<>Run this in your project folder. First time? <Link href="/docs/installation" className={underline}>See how to set up</Link>.</>}>
            <InstallCommand name={item.name} />
          </Section>

          {isTemplate ? (
            <Section id="inside" title="What you get"><p className="max-w-3xl whitespace-pre-line text-pretty leading-relaxed text-muted-foreground">{item.docs}</p></Section>
          ) : (
            <Section id="use" title="Use it" text="Paste this into your page, then put in your own words and pictures.">
              <Example><CodeBlock code={asPage(item.docs)} title="app/page.tsx" /></Example>
            </Section>
          )}

          {!isTemplate && <Section id="props" title="Settings" text={props.length ? "Everything you can pass to it." : "There is nothing to set. Put it on the page and it works."}>{props.length > 0 && <PropsList props={props} />}</Section>}

          <Section id="code" title={isTemplate ? "All the files" : "The whole component"} text={isTemplate ? undefined : "The command above adds this file for you. You can also copy it by hand."}>
            <div className="space-y-3">
              <CodeBrowser name={item.name} files={files} />
              {theme && !isTemplate && (
                <details className="group rounded-2xl bg-card">
                  <summary className="flex h-12 cursor-pointer list-none items-center gap-3 px-4 text-sm [&::-webkit-details-marker]:hidden">
                    <span className="flex -space-x-1">{["background", "card", "muted", "primary"].map((k) => <span key={k} className="size-4 rounded-full border" style={{ background: theme.vars[`--${k}`] }} />)}</span>
                    <span className="font-medium">Colours in the preview</span>
                    <span className="truncate text-muted-foreground max-sm:hidden">Optional. It uses your own shadcn colours without them.</span>
                    <ChevronRight aria-hidden className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-90" />
                  </summary>
                  <div className="px-1.5 pb-1.5"><CodeBlock code={themeCss(theme.id)} lang="css" title="globals.css" /></div>
                </details>
              )}
            </div>
          </Section>
        </div>

        <aside aria-label="Details">
          <div className="xl:sticky xl:top-24">
            <h2 className="mb-1.5 text-xl font-medium tracking-[-0.01em] max-xl:sr-only">Details</h2>
            <dl className="divide-y text-[0.9375rem] max-xl:grid max-xl:gap-x-10 max-xl:divide-y-0 sm:max-xl:grid-cols-2">
              {isTemplate && <Fact name="Made for">{kindLabel(item, owner)}</Fact>}
              {kindOf && <Fact name="Kind"><Link href={`/${owner}/${kindOf.id}`} className="tap underline-offset-4 hover:underline">{kindOf.title}</Link></Fact>}
              <Fact name="Files">{files.length}</Fact>
              <Fact name="Lines of code">{files.reduce((n, f) => n + f.lines, 0).toLocaleString("en")}</Fact>
              <Fact name="Extra packages">{item.dependencies.length ? item.dependencies.map((d, i) => <span key={d}>{i > 0 && ", "}<a href={`https://www.npmjs.com/package/${d}`} target="_blank" rel="noreferrer" className="tap underline-offset-4 hover:underline">{d}</a></span>) : "None"}</Fact>
              {borrows && <Fact name="Pictures"><Link href={`/docs/${isTemplate ? "templates#where-things-are-in-a-scroll-website" : "backgrounds#pictures"}`} className="tap underline underline-offset-4">Copy them before you go live</Link></Fact>}
              {item.name.startsWith("ascii-") && <Fact name="Guide"><Link href={`/docs/${item.name}`} className="tap underline underline-offset-4">All its settings</Link></Fact>}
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
        <section aria-labelledby="more" className="mt-20">
          <div className="mb-5 flex items-baseline justify-between gap-6">
            <h2 id="more" className="text-xl font-medium tracking-[-0.01em]">More in {kindOf.title.toLowerCase()}</h2>
            <Link href={`/${owner}/${kindOf.id}`} className="tap shrink-0 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline">See all {kindOf.items.length}</Link>
          </div>
          <ul className={`grid gap-x-5 gap-y-7 sm:grid-cols-2 ${alike.length > 2 ? "xl:grid-cols-4" : ""}`}>
            {alike.map((i) => <li key={i.name} className="min-w-0"><ComponentCard name={i.name} title={i.title} note={isTemplate ? kindLabel(i, owner) : undefined} stage={i.meta.stage} theme={i.meta.theme} base={`/${owner}`} /></li>)}
          </ul>
        </section>
      )}
      </SetupProvider>
    </article>
  );
}

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ComponentCard } from "@/components/site/component-card";
import { CodeBlock } from "@/components/site/code-block";
import { InstallCommand } from "@/components/site/install-command";
import { LivePreview } from "@/components/site/live-preview";
import { PageHeader } from "@/components/site/page-header";
import { PreviewStage } from "@/components/site/preview-stage";
import { BookmarkButton } from "@/components/auth/bookmark-button";
import { PromptMenu } from "@/components/site/prompt-menu";
import { getFiles, getItem, getNeighbours, getKindOf, getSource, ownerOf, type Owner } from "@/lib/registry";
import { THEMES, themeCss } from "@/lib/themes";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="max-w-[56rem] space-y-3">
      <h2 className="text-xl font-medium tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

/** Shared by /components/[slug] and /templates/[slug]. Sends a visitor to the right one. */
export async function ItemView({ slug, kind }: { slug: string; kind: Owner }) {
  const item = getItem(slug);
  if (!item) notFound();
  const owner = ownerOf(item);
  if (owner !== kind) redirect(`/${owner}/${slug}`);

  const source = getSource(item);
  const { previous, next } = getNeighbours(item.name, owner);
  const isTemplate = item.categories[0] === "templates";
  const files = isTemplate ? getFiles(item) : [];
  const theme = item.meta.theme ? THEMES[item.meta.theme] : undefined;
  const kindOf = getKindOf(item.name, owner);
  const place = kindOf ? kindOf.items.findIndex((i) => i.name === item.name) : 0;
  // The next few of the same kind, going round to the start.
  const alike = kindOf ? Array.from({ length: Math.min(3, kindOf.items.length - 1) }, (_, i) => kindOf.items[(place + i + 1) % kindOf.items.length]) : [];
  const packages = [...item.dependencies, "clsx", "tailwind-merge"];

  const code = (text: string) => <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{text}</code>;
  const adds = (
    <p className="text-sm text-muted-foreground">
      The command adds {code(isTemplate ? item.name : `${item.name}.tsx`)} to your project and installs{" "}
      {packages.map((pkg, i) => <span key={pkg}>{code(pkg)}{i < packages.length - 2 ? ", " : i === packages.length - 2 ? " and " : ""}</span>)}.
      {isTemplate ? " Prefer to copy by hand? Every file is below." : " Prefer to copy by hand? The full source is below."}
    </p>
  );

  return (
    <article className="mx-auto max-w-[72rem] space-y-12">
      <div className="space-y-6">
      <PageHeader
        title={item.title}
        text={item.description}
        before={kindOf && <Link href={`/${owner}/${kindOf.id}`} className="mb-3 inline-block text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline">{kindOf.title}</Link>}
      >
        <BookmarkButton kind={owner} slug={item.name} variant="pill" />
        <PromptMenu item={item} />
      </PageHeader>
      <InstallCommand name={item.name} v0={!isTemplate} />
      </div>

      {isTemplate ? (
        <div className="space-y-3">
          <LivePreview src={item.meta.preview!} title={item.title} interactive />
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>The real site, running. Click and scroll inside it.</span>
            <a href={item.meta.preview} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-medium text-foreground underline-offset-4 hover:underline">
              Open full size <ArrowRight className="size-4 -rotate-45" />
            </a>
          </div>
        </div>
      ) : (
        <PreviewStage name={item.name} stage={item.meta.stage} theme={item.meta.theme} wide={item.meta.wide} usage={item.docs} />
      )}

      {isTemplate ? (
        <>
          <Section title="Routes">
            <ul className="divide-y rounded-xl border">
              {item.meta.routes?.map((r) => (
                <li key={r} className="flex items-center justify-between px-4 py-2.5 font-mono text-sm">
                  <span>{item.meta.route}{r === "/" ? "" : r}</span>
                  {!r.includes("[") && <a href={`${item.meta.preview}${r === "/" ? "" : r}`} target="_blank" rel="noreferrer" className="text-xs text-muted-foreground hover:text-foreground">Open</a>}
                </li>
              ))}
            </ul>
          </Section>
          <Section title="What you get">
            <p className="whitespace-pre-line text-sm text-muted-foreground">{item.docs}</p>
            {adds}
          </Section>
          <Section title={`Files (${files.length})`}>
            <div className="space-y-2">
              {files.map((f) => (
                <details key={f.path} className="group rounded-xl border">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 font-mono text-sm">
                    <span className="truncate">{f.target}</span>
                    <span className="shrink-0 text-xs text-muted-foreground group-open:hidden">Show source</span>
                  </summary>
                  <div className="border-t p-2">
                    <CodeBlock code={f.code} title={f.target} maxHeight="max-h-[28rem]" />
                  </div>
                </details>
              ))}
            </div>
          </Section>
        </>
      ) : (
        <>
          <Section title="Usage">
            <CodeBlock code={item.docs} title="example.tsx" />
            {adds}
          </Section>

          <Section title="Source">
            <CodeBlock code={source} title={`components/${item.name}.tsx`} maxHeight="max-h-[36rem]" />
          </Section>
        </>
      )}

      {theme && !isTemplate && (
        <Section title="Theme">
          <p className="text-sm text-muted-foreground">
            This one was designed with the <strong className="font-medium text-foreground">{theme.name}</strong> preset in{" "}
            <strong className="font-medium text-foreground">{theme.font.label}</strong>. The component only reads your shadcn tokens, so
            it also works in your own theme. Paste this if you want the exact look.
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {["background", "card", "muted", "primary"].map((k) => (
              <span key={k} className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <span className="size-3.5 rounded-full border" style={{ background: theme.vars[`--${k}`] }} />
                {k}
              </span>
            ))}
          </div>
          <CodeBlock code={themeCss(theme.id)} lang="css" title="globals.css" />
        </Section>
      )}

      {alike.length > 1 && kindOf && (
        <section aria-label={`More in ${kindOf.title}`} className="border-t pt-8">
          <h2 className="mb-5 text-xl font-medium tracking-tight">More in {kindOf.title.toLowerCase()}</h2>
          <ul className="grid gap-x-5 gap-y-6 sm:grid-cols-3">
            {alike.map((i) => <li key={i.name}><ComponentCard name={i.name} title={i.title} stage={i.meta.stage} theme={i.meta.theme} base={`/${owner}`} /></li>)}
          </ul>
        </section>
      )}

      <nav aria-label={`More ${owner}`} className="flex justify-between gap-6 border-t pt-6 text-sm">
        {previous ? (
          <Link href={`/${owner}/${previous.name}`} className="flex items-center gap-2 py-1 text-muted-foreground transition-colors hover:text-foreground"><ArrowLeft className="size-4" /> {previous.title}</Link>
        ) : <span />}
        {next && (
          <Link href={`/${owner}/${next.name}`} className="flex items-center gap-2 py-1 text-right text-muted-foreground transition-colors hover:text-foreground">{next.title} <ArrowRight className="size-4" /></Link>
        )}
      </nav>
    </article>
  );
}

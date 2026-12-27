import { BrandLogo } from "@/components/design/brand-logo";
import type { DesignDoc } from "@/lib/design";

/** A small page drawn only from the tokens in the file: page colour, type, button, card and lines. */
export function Specimen({ d }: { d: DesignDoc }) {
  const { heading, button, surface, line, muted, radius } = d.specimen;
  const round = `min(${radius}, 20px)`;
  return (
    <figure>
      <div className="grid gap-10 overflow-hidden rounded-2xl border p-6 sm:p-10 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-14" style={{ background: d.tone.page, color: d.tone.ink, fontFamily: heading.family }}>
        <div className="min-w-0">
          <BrandLogo slug={d.slug} name={d.name} large="start" />
          <p className="mt-16 text-balance text-4xl leading-[1.08] sm:text-5xl lg:mt-24 lg:text-6xl" style={{ fontWeight: heading.weight, letterSpacing: heading.tracking }}>
            The way {d.name} puts words on a page
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5 text-sm">
            <span className="inline-flex h-11 items-center px-6 font-medium" style={{ background: button.background, color: button.color, borderRadius: button.radius }}>Main button</span>
            <span className="font-medium underline underline-offset-4">Text link</span>
          </div>
        </div>
        <div className="p-6 text-sm" style={{ background: surface, border: `1px solid ${line}`, borderRadius: round, color: d.tone.ink }}>
          <dl>
            {[["Heading weight", String(heading.weight)], ["Letter spacing", heading.tracking], ["Typeface", d.fonts[0]], ["Colours", String(d.colors.length)]].filter(([, v]) => v).map(([k, v], i) => (
              <div key={k} className="flex justify-between gap-6 py-3" style={i ? { borderTop: `1px solid ${line}` } : undefined}>
                <dt style={{ color: surface === d.tone.page ? muted : undefined }}>{k}</dt>
                <dd className="truncate font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <figcaption className="mt-3 text-[0.8125rem] text-muted-foreground">Drawn from the values in this file. If you do not have the brand typeface, a similar one from your device stands in.</figcaption>
    </figure>
  );
}

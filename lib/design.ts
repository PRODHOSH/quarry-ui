import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import index from "@/lib/design-index.json";

export type DesignMeta = { slug: string; name: string; category: string; tagline: string };
export type DesignDoc = DesignMeta & {
  body: string;
  colors: { key: string; value: string }[];
  fonts: string[];
  swatch: string[];
  tone: DesignTone;
  specimen: DesignSpecimen;
  bytes: number;
};
/** The brand on its own page colour, for tiles that show colour on demand. */
export type DesignTone = { page: string; ink: string; mark: string };
/** Enough of the system to draw a small sample of it. */
export type DesignSpecimen = {
  heading: { family: string; weight: number; tracking: string };
  button: { background: string; color: string; radius: string };
  surface: string;
  line: string;
  muted: string;
  radius: string;
};

const FILES = join(process.cwd(), "public", "design-md");
const PREFER = ["primary", "canvas", "background", "surface", "ink", "text", "accent", "brand", "secondary", "foreground"];

export const CATEGORY_ORDER = ["AI & LLM", "Developer tools", "Backend & DevOps", "Productivity & SaaS", "Design & creative", "Fintech", "Commerce", "Media & tech", "Automotive"];

export function getDesignIndex(): DesignMeta[] {
  return index as DesignMeta[];
}

/** The brands of each category. Every category has a page at /design/<id>. */
export const getDesignGroups = () =>
  CATEGORY_ORDER.map((title) => ({ title, id: title.toLowerCase().replace(/[^a-z]+/g, "-"), brands: getDesignIndex().filter((d) => d.category === title) })).filter((g) => g.brands.length);

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [light(a), light(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
/** The first candidate that reads on the page colour, or plain black or white. */
const reads = (page: string, wanted: (string | undefined)[], least: number) =>
  wanted.find((c): c is string => !!c && contrast(page, c) >= least) ?? (light(page) > 0.4 ? "#111111" : "#ffffff");

const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);

function parse(raw: string) {
  const fm = raw.match(/^---\n([\s\S]*?)\n---\n/);
  const front = fm ? fm[1] : "";
  const body = fm ? raw.slice(fm[0].length) : raw;

  const colors: { key: string; value: string }[] = [];
  const block = front.match(/^colors:\n((?:[ \t]+.*\n?)+)/m);
  if (block) {
    for (const line of block[1].split("\n")) {
      const m = line.match(/^\s+([\w-]+):\s*"?(#[0-9a-fA-F]{6})"?/);
      if (m) colors.push({ key: m[1], value: m[2].toLowerCase() });
    }
  }

  const fonts: string[] = [];
  for (const m of front.matchAll(/fontFamily:\s*(.+)/g)) {
    const first = m[1].split(",")[0].trim().replace(/^["']+|["']+$/g, "");
    if (first && !fonts.includes(first)) fonts.push(first);
  }

  const pick: string[] = [];
  for (const key of PREFER) {
    const c = colors.find((x) => x.key === key || x.key.startsWith(key + "-"));
    if (c && !pick.includes(c.value)) pick.push(c.value);
    if (pick.length >= 5) break;
  }
  for (const c of colors) {
    if (pick.length >= 6) break;
    if (isHex(c.value) && !pick.includes(c.value)) pick.push(c.value);
  }
  const color = (...keys: string[]) => {
    for (const k of keys) {
      const c = colors.find((x) => x.key === k) ?? colors.find((x) => x.key.startsWith(`${k}-`));
      if (c) return c.value;
    }
  };
  const page = color("canvas", "background", "bg", "surface") ?? "#ffffff";
  const primary = color("primary", "accent", "brand");
  const ink = reads(page, [color("ink", "text", "foreground", "on-background"), color("body")], 4.5);

  /** Values such as "{colors.primary}" point at another line of the file. */
  const follow = (v?: string): string | undefined => {
    const ref = v?.match(/^\{(\w+)\.([\w-]+)\}$/);
    if (!ref) return v;
    if (ref[1] === "colors") return colors.find((c) => c.key === ref[2])?.value;
    return front.match(new RegExp(`^${ref[1]}:\\n(?:[ \\t]+.*\\n)*?[ \\t]+${ref[2]}:[ \\t]*"?([^"\\n]+)`, "m"))?.[1].trim();
  };
  const field = (chunk: string | undefined, name: string) => follow(chunk?.match(new RegExp(`${name}:\\s*"?([^"\\n]+)"?`))?.[1].trim());
  const type = front.match(/^typography:\n\s+[\w-]+:\n((?: {4}.*\n)+)/m)?.[1];
  const button = front.match(/^\s+button-primary:\n((?: {4}.*\n?)+)/m)?.[1];
  const fill = field(button, "backgroundColor");
  const background = fill && isHex(fill) ? fill : (primary ?? ink);
  const tracking = parseFloat(field(type, "letterSpacing") ?? "0"), size = parseFloat(field(type, "fontSize") ?? "0");

  return {
    body,
    colors,
    fonts: fonts.slice(0, 4),
    swatch: pick.slice(0, 6),
    tone: { page, ink, mark: reads(page, [primary, ink], 2.2) },
    specimen: {
      heading: {
        family: type?.match(/fontFamily:\s*(.+)/)?.[1].trim().replace(/^"|"$/g, "") ?? "system-ui, sans-serif",
        weight: parseInt(field(type, "fontWeight") ?? "600") || 600,
        tracking: size ? `${+(tracking / size).toFixed(3)}em` : "0",
      },
      button: { background, color: reads(background, [field(button, "textColor")].filter((c) => c && isHex(c)), 3), radius: field(button, "rounded") ?? "8px" },
      surface: color("surface-card", "canvas-soft", "surface-soft", "surface", "canvas-elevated") ?? page,
      line: color("hairline", "border", "divider") ?? ink,
      muted: reads(page, [color("body"), color("ink-mute", "muted", "ink-secondary", "text-secondary")], 4),
      radius: follow("{rounded.lg}") ?? follow("{rounded.md}") ?? "12px",
    },
  };
}

const cache = new Map<string, DesignDoc>();

export function getDesign(slug: string): DesignDoc | null {
  const meta = getDesignIndex().find((d) => d.slug === slug);
  if (!meta) return null;
  const hit = cache.get(slug);
  if (hit) return hit;
  const raw = readFileSync(join(FILES, `${slug}.md`), "utf-8").replace(/\r/g, "");
  const doc: DesignDoc = { ...meta, ...parse(raw), bytes: Buffer.byteLength(raw) };
  cache.set(slug, doc);
  return doc;
}

const GROUP_TESTS: [string, RegExp][] = [
  ["Status", /semantic|success|error|warning|danger|info|positive|negative|critical/],
  ["Text", /^(ink|text|body|muted|on-|foreground|charcoal|slate|steel|stone|link|heading|caption)/],
  ["Surfaces and lines", /canvas|surface|background|^bg|hairline|border|divider|card|overlay|outline|shadow/],
];
/** The palette in the order you would use it: brand, surfaces, text, status. */
export function groupColors(colors: DesignDoc["colors"]) {
  const of = (key: string) => GROUP_TESTS.find(([, t]) => t.test(key))?.[0] ?? "Brand";
  return ["Brand", "Surfaces and lines", "Text", "Status"].map((title) => ({ title, colors: colors.filter((c) => of(c.key) === title) })).filter((g) => g.colors.length);
}

/** Light data for the tiles: name, category, a few colours and the brand's own page colour. */
export function getDesignCards() {
  return getDesignIndex().map((m) => {
    const d = getDesign(m.slug)!;
    return { slug: m.slug, name: m.name, category: m.category, tagline: m.tagline, swatch: d.swatch, tone: d.tone };
  });
}

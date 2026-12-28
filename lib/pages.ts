import "server-only";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { Metadata } from "next";
import { getDesign, getDesignGroups, getDesignIndex } from "@/lib/design";
import { getDocs, type Block } from "@/lib/docs";
import dates from "@/lib/lastmod.json";
import media from "@/lib/media.json";
import { byBest } from "@/lib/rank";
import { getItems, getKindOf, getKinds, getSource, itemsOf, ownerOf, type Owner, type RegistryItem } from "@/lib/registry";
import { NAMESPACE, registryUrl, SITE_NAME, SITE_URL, SOCIAL } from "@/lib/site";

/**
 * Every public page, once. Titles, descriptions, share pictures, structured data, the sitemaps, the Markdown copies and
 * llms.txt are all made from this list, so they always agree. scripts/make-seo.mjs turns it into files.
 */
export type Page = {
  path: string;
  /** Which sitemap it belongs to. */
  map: "pages" | Owner | "design" | "docs";
  title: string;
  description: string;
  heading: string;
  trail: { name: string; path: string }[];
  /** Pictures of the page's own subject, for the image sitemap. */
  images: string[];
  film?: string;
  share: { look: "split" | "wall" | "brand"; line: string; stills: string[]; tone?: { page: string; ink: string }; swatch?: string[] };
  /** Left out for pages written by hand. The build reads those from the finished page. */
  markdown?: string;
  /** What a change is measured by. */
  source: string;
  ld: Record<string, unknown>[];
};

const SECTIONS: Record<Owner, { name: string; title: string; description: string; line: string }> = {
  components: { name: "Components", title: "Free React components with real motion", description: "Free React components for heroes, footers, menus, type, galleries, forms and 404 pages. Each is one Tailwind CSS file you install with shadcn and own.", line: "Free React components, one file each" },
  templates: { name: "Templates", title: "Free Next.js templates with 3D scroll", description: "Free Next.js website templates with 3D scroll films for cafés, hotels, clinics, shops and portfolios, plus full app templates. Install one with shadcn.", line: "Free Next.js websites and apps" },
  backgrounds: { name: "Backgrounds", title: "Animated React backgrounds", description: "Free animated backgrounds for React: painted places, weather, liquid metal, glass and soft light. They answer the pointer and rest when out of view.", line: "Free animated backgrounds for React" },
  loaders: { name: "Loaders", title: "React loaders and spinners", description: "Free React loaders and spinners for buttons, lists and whole screens. Each is one small file in your own text colour, installed with one shadcn command.", line: "Free React loaders and spinners" },
};

/** What people type when they look for each kind. `one` describes a single item of it. */
const KIND: Record<string, { title: string; description: string; one: string }> = {
  heroes: { one: "React hero section", title: "React hero sections", description: "Free React hero sections built around one idea people remember, such as a jacket you unzip. Tailwind CSS, one file each, installed with shadcn." },
  features: { one: "React feature section", title: "React feature sections", description: "Free React feature sections that are not three cards in a row: a guided zoom, shifting panes, an exploded view and a before and after. Tailwind CSS, one file each." },
  type: { one: "React text effect", title: "React text effects and animated headlines", description: "Free React text effects: headlines you can inflate, sew, magnetise and light from the side. Real, selectable text in one Tailwind CSS file each." },
  navigation: { one: "React navigation menu", title: "React navigation menus", description: "Free React navigation menus worth opening, from a folded paper map to a full screen overlay. Keyboard friendly, one file each, installed with shadcn." },
  cards: { one: "React card and gallery component", title: "React cards and image galleries", description: "Free React cards and image galleries that are not another grid: a record crate, a contact sheet, photos on a clothesline. One file each, with shadcn." },
  scroll: { one: "React scroll animation", title: "React scroll animations", description: "Free React scroll animations for telling a story down the page. They run backwards too and hold still for reduced motion. One file each, with shadcn." },
  interactions: { one: "interactive React component", title: "Interactive React components", description: "Free interactive React components that behave like the real thing: a lamp on a pull cord, a paper shredder, a flap board. One file each, with shadcn." },
  forms: { one: "React form component", title: "React form and pricing components", description: "Free React form and pricing components: a wall calendar, a lock code, a tape measure slider and a printed receipt. Accessible, one file each, with shadcn." },
  footers: { one: "animated React footer", title: "Animated React footers", description: "Free animated React footers with a pool, a lighthouse, lanterns, a whale and more. Your links stay real HTML. One Tailwind CSS file each, with shadcn." },
  "not-found": { one: "React 404 page", title: "React 404 pages", description: "Free React and Next.js 404 pages people will not mind landing on: bare rock, a poster, dots and ASCII. One Tailwind CSS file each, installed with shadcn." },
  "food-and-travel": { one: "", title: "Restaurant, café and hotel website templates", description: "Free Next.js templates for a café, a pizzeria, a hotel, a night train and a travel company, each opening with a 3D film that plays as you scroll." },
  portfolios: { one: "", title: "Portfolio website templates", description: "Free Next.js portfolio templates for a photographer and a student, with 3D scroll films, project pages and a contact form. Install with one command." },
  shops: { one: "", title: "Fashion and shop website templates", description: "Free Next.js templates for a fashion label, a flower shop and a soda brand, each with a 3D scroll film and product sections ready for your own shop." },
  business: { one: "", title: "Business and startup website templates", description: "Free Next.js templates for a startup, a machine shop, an event company and a coaching class. 3D scroll films, prices, forms and clear sections." },
  homes: { one: "", title: "Real estate and interior design templates", description: "Free Next.js templates for real estate and interior design. Walk through the rooms in 3D as you scroll, then see plans, prices and a contact form." },
  "health-and-beauty": { one: "", title: "Gym, salon and clinic website templates", description: "Free Next.js templates for a gym, a hair salon, a dentist and an eye clinic, with 3D scroll films, prices, opening hours and booking forms." },
  apps: { one: "", title: "Next.js app templates", description: "Free Next.js app templates with real screens, routes and state: an AI chat, a file manager and a learning platform. Demo data included, ready for yours." },
  places: { one: "animated landscape background for React", title: "Animated landscape backgrounds for React", description: "Free animated landscape backgrounds for React: a chapel in the Alps, a marble coast, a valley of fireflies. Painted scenes with real weather in them." },
  sky: { one: "animated sky background for React", title: "Animated sky and weather backgrounds", description: "Free animated sky backgrounds for React, with clouds, far storms, stars, a flock of birds and an eruption. One file each, and still for reduced motion." },
  "metal-and-glass": { one: "metal and glass background for React", title: "Liquid metal and glass backgrounds", description: "Free liquid chrome, steel, molten glass and fogged window backgrounds for React. WebGL surfaces that bend the light, in one file each, with shadcn." },
  "light-and-cloth": { one: "soft animated background for React", title: "Soft light and fabric backgrounds", description: "Free React backgrounds made of light and cloth: petals, soft folds, velvet curtains, light beams and palm shadows. One file each, installed with shadcn." },
  "dots-and-lines": { one: "animated pattern background for React", title: "Animated dot, line and ASCII backgrounds", description: "Free pattern backgrounds for React: dot ripples, contour lines, glow trails and ASCII water that answer the pointer. One file each, with shadcn." },
};

const TEMPLATE: Record<string, string> = {
  "ai-chat": "Next.js AI chat template", "file-manager": "Next.js file manager template", lms: "Next.js LMS template", abyss: "Next.js AI chat and login template",
  corvelle: "train travel website template", tizzone: "pizza restaurant website template", mintwell: "dentist website template", ondee: "hair salon website template", aperta: "eye clinic website template",
  "field-day": "flower shop website template", tickle: "drinks brand website template", grunthaus: "gym website template", "ines-varga": "photographer portfolio template", "sundial-house": "real estate website template",
  proofwell: "coaching institute website template", "the-long-dusk": "hotel website template", oyane: "fashion website template", foldaway: "travel agency website template", "studio-hessian": "interior design website template",
  ninebore: "manufacturing website template", flockdesk: "SaaS startup website template", halfpast: "event company website template", "nila-raman": "student portfolio template", "long-pour": "café website template",
};

const BRAND = ` | ${SITE_NAME}`;
const abs = (path: string) => SITE_URL + (path === "/" ? "" : path);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Whole sentences up to what a result shows, filled up with facts when there is room. */
function fit(text: string, facts: string[]) {
  const sentences = text.trim().split(/(?<=[.!?])\s+/);
  let out = "";
  for (const s of sentences) {
    if ((out + " " + s).trim().length > 158) break;
    out = `${out} ${s}`.trim();
  }
  if (!out) out = `${text.slice(0, 154).replace(/[\s,]+\S*$/, "")}…`;
  if (!/[.!?…]$/.test(out)) out += ".";
  for (const f of facts) if (out.length < 120 && out.length + f.length < 160) out += ` ${f}`;
  return out;
}

const still = (name: string) => `/thumbs/${name}.webp?v=${(media as Record<string, { still?: string }>)[name]?.still ?? ""}`;
const best = (items: RegistryItem[]) => {
  const list = byBest(items), first = list.map((i) => still(i.name));
  // A kind with only a few templates also shows later scenes of their films, so no picture comes twice.
  return first.length < 7 ? [...first, ...[4, 2, 5].flatMap((n) => list.filter((i) => i.meta.tags?.includes("Scroll film")).map((i) => `/video/templates/${i.name}-${n}.webp`))] : first;
};
const link = (path: string, title: string, text: string) => `- [${title}](${abs(path)}.md): ${text}`;
const page = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join("\n\n") + "\n";

const ORG = { "@id": `${SITE_URL}/#organization` };
const FREE = { license: "https://opensource.org/license/mit", isAccessibleForFree: true };

function blocks(list: Block[], level = 2): string {
  return list
    .map((b) => {
      switch (b.t) {
        case "p": return b.text;
        case "h3": return `${"#".repeat(level)} ${b.text}`;
        case "code": return `${b.title ? `\`${b.title}\`\n\n` : ""}\`\`\`${b.lang ?? ""}\n${b.code}\n\`\`\``;
        case "list": return b.items.map((x, i) => `${b.ordered ? `${i + 1}.` : "-"} ${x}`).join("\n");
        case "table": return [b.head, b.head.map(() => "---"), ...b.rows].map((r) => `| ${r.map((c) => c.replace(/\|/g, "\\|")).join(" | ")} |`).join("\n");
        case "note": return `> ${b.title ? `**${b.title}** ` : ""}${b.text}`;
        case "cards": return b.items.map((i) => `- [${i.title}](${i.href.startsWith("/") ? `${abs(i.href)}.md` : i.href}): ${i.text}`).join("\n");
        case "steps": return b.items.map((i, n) => `${"#".repeat(level + 1)} ${n + 1}. ${i.title}\n\n${blocks(i.blocks, level + 2)}`).join("\n\n");
        case "tabs": return b.tabs.map((t) => `${"#".repeat(level + 1)} ${t.label}\n\n${blocks(t.blocks, level + 2)}`).join("\n\n");
      }
    })
    .join("\n\n");
}

function sectionPage(owner: Owner): Page {
  const s = SECTIONS[owner], items = itemsOf(owner), kinds = getKinds(owner);
  const row = (i: RegistryItem) => link(`/${owner}/${i.name}`, i.title, i.description);
  return {
    path: `/${owner}`, map: "pages", title: s.title, description: s.description, heading: s.name, trail: [],
    images: [], share: { look: "wall", line: s.line, stills: best(items) },
    markdown: page(`# ${s.name}`, s.description, ...(kinds.length ? kinds.map((k) => `## [${k.title}](${abs(`/${owner}/${k.id}`)}.md)\n\n${k.text}\n\n${k.items.map(row).join("\n")}`) : [items.map(row).join("\n")])),
    source: items.map((i) => i.name).join(), ld: [listOf(s.title, `/${owner}`, items.map((i) => ({ name: i.title, path: `/${owner}/${i.name}` })))],
  };
}

const listOf = (name: string, path: string, items: { name: string; path: string }[]) => ({
  "@type": "CollectionPage", "@id": abs(path), name, url: abs(path), isPartOf: { "@id": `${SITE_URL}/#website` },
  mainEntity: { "@type": "ItemList", numberOfItems: items.length, itemListElement: items.map((i, n) => ({ "@type": "ListItem", position: n + 1, name: i.name, url: abs(i.path) })) },
});

const kindPages = (owner: Owner): Page[] =>
  getKinds(owner).map((k) => {
    const seo = KIND[k.id] ?? { title: k.title, description: k.text }, path = `/${owner}/${k.id}`;
    return {
      path, map: owner, title: seo.title, description: seo.description, heading: k.title, trail: [{ name: SECTIONS[owner].name, path: `/${owner}` }],
      images: [], share: { look: "wall" as const, line: `${k.items.length} to choose from, free with shadcn`, stills: best(k.items) },
      markdown: page(`# ${k.title}`, `${k.text} ${seo.description}`, k.items.map((i) => link(`/${owner}/${i.name}`, i.title, i.description)).join("\n")),
      source: k.items.map((i) => i.name).join(), ld: [listOf(seo.title, path, k.items.map((i) => ({ name: i.title, path: `/${owner}/${i.name}` })))],
    };
  });

function itemPage(i: RegistryItem): Page {
  const owner = ownerOf(i), path = `/${owner}/${i.name}`, kind = getKindOf(i.name, owner), template = owner === "templates";
  const one = template ? (TEMPLATE[i.name] ?? "Next.js template") : owner === "loaders" ? "React loader" : (KIND[kind?.id ?? ""]?.one || "React component");
  const film = template && i.meta.tags?.includes("Scroll film") ? `/video/templates/${i.name}.mp4` : undefined;
  const packages = i.dependencies.length ? i.dependencies.map((d) => `\`${d}\``).join(", ") : "none beyond React";
  const pictures = film ? [`/video/templates/${i.name}.webp`, ...[1, 2, 3, 4, 5, 6].map((n) => `/video/templates/${i.name}-${n}.webp`)] : [still(i.name)];
  const alike = (kind?.items ?? itemsOf(owner)).filter((x) => x.name !== i.name).slice(0, 6);
  return {
    path, map: owner, title: `${i.title}: ${one}`, heading: i.title,
    description: fit(i.description, [`Free ${template && !one.startsWith("Next") ? `Next.js ${one}` : one}.`, "Install it with one shadcn command.", "MIT licensed."]),
    trail: [{ name: SECTIONS[owner].name, path: `/${owner}` }, ...(kind ? [{ name: kind.title, path: `/${owner}/${kind.id}` }] : [])],
    images: pictures, film,
    share: { look: "split", line: `Free ${one}`, stills: [film ? pictures[0] : still(i.name)] },
    markdown: page(
      `# ${i.title}`, `> ${i.description}`,
      [`- Type: ${cap(one)}`, `- Page: ${abs(path)}`, template && i.meta.preview && `- Live demo: ${abs(i.meta.preview)}`, `- Extra packages: ${packages}`, i.meta.routes && `- Routes: ${i.meta.routes.map((r) => `\`${r}\``).join(", ")}`, "- Licence: MIT, free for personal and client work"].filter(Boolean).join("\n"),
      `## Install\n\n\`\`\`bash\nnpx shadcn@latest add ${registryUrl(i.name)}\n\`\`\`\n\nWith the registry set up once, \`npx shadcn@latest add ${NAMESPACE}/${i.name}\` does the same.`,
      template ? `## What you get\n\n${i.docs}` : `## Use it\n\n\`\`\`tsx\n${i.docs}\n\`\`\``,
      template ? `## Source\n\nEvery file is in the registry entry: ${registryUrl(i.name)}` : `## Source\n\n\`\`\`tsx\n${getSource(i).trim()}\n\`\`\``,
      alike.length > 0 && `## More like this\n\n${alike.map((x) => link(`/${owner}/${x.name}`, x.title, x.description)).join("\n")}`,
    ),
    source: i.description + i.docs + getSource(i),
    ld: [
      {
        "@type": "SoftwareSourceCode", "@id": abs(path), name: i.title, headline: `${i.title}: ${one}`, description: i.description, url: abs(path),
        image: pictures.slice(0, film ? 1 : undefined).map(abs), programmingLanguage: "TypeScript", runtimePlatform: template ? "Next.js" : "React",
        codeRepository: SOCIAL.github, codeSampleType: template ? "template" : "full solution", keywords: [one, "shadcn", "Tailwind CSS", ...i.dependencies].join(", "), creator: ORG, publisher: ORG, ...FREE,
      },
      ...(film ? [{ "@type": "VideoObject", name: `${i.title}: a film of the template`, description: i.description, thumbnailUrl: [abs(pictures[0])], contentUrl: abs(film), uploadDate: "published", creator: ORG }] : []),
    ],
  };
}

function build(): Page[] {
  const items = getItems(), docs = getDocs(), n = (o: Owner) => items.filter((i) => ownerOf(i) === o).length;
  const wall = best(items);
  const home: Page = {
    path: "/", map: "pages", title: `Free React components and Next.js templates | ${SITE_NAME}`, heading: "Moving parts for React websites", trail: [],
    description: "Free, open source React components, 3D scroll templates and animated backgrounds. Install with one shadcn command or hand a prompt to your AI tool.",
    images: [], share: { look: "wall", line: "Free React components, templates and live backgrounds", stills: wall },
    markdown: page(
      `# ${SITE_NAME}`, `> Free, open source React components, Next.js templates, animated backgrounds and loaders. The code is copied into your project and is yours to change.`,
      `${SITE_NAME} has ${n("components")} components, ${n("templates")} templates, ${n("backgrounds")} backgrounds, ${n("loaders")} loaders and ${getDesignIndex().length} DESIGN.md briefs. Everything installs with the shadcn CLI, works with React and Tailwind CSS, and is MIT licensed.`,
      `\`\`\`bash\nnpx shadcn@latest add ${SITE_URL}/r/<name>.json\n\`\`\``,
      ...(Object.keys(SECTIONS) as Owner[]).map((o) => `## [${SECTIONS[o].name}](${abs(`/${o}`)}.md)\n\n${getKinds(o).map((k) => link(`/${o}/${k.id}`, k.title, k.text)).join("\n") || SECTIONS[o].description}`),
      `## [Brand styles](${abs("/design")}.md)\n\n${getDesignGroups().map((g) => link(`/design/${g.id}`, g.title, g.brands.map((b) => b.name).join(", "))).join("\n")}`,
      `## Documentation\n\n${docs.map((d) => link(`/docs/${d.slug}`, d.title, d.lead)).join("\n")}`,
    ),
    source: items.map((i) => i.name).join(),
    ld: [
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, alternateName: ["QuarryUI", "quarryui.tech"], url: `${SITE_URL}/`, inLanguage: "en", publisher: ORG },
      { "@type": "Organization", ...ORG, name: SITE_NAME, url: `${SITE_URL}/`, logo: { "@type": "ImageObject", url: abs("/brand/mark-512.png"), width: 512, height: 512 }, sameAs: [SOCIAL.github] },
    ],
  };

  const brands = getDesignIndex(), groups = getDesignGroups();
  const design: Page[] = [
    {
      path: "/design", map: "pages", title: "DESIGN.md files of famous design systems", heading: "Brand styles", trail: [],
      description: `Free DESIGN.md files for ${brands.length} well known brands. Drop one in your project and your AI coding tool builds with those colours, type and spacing.`,
      images: [], share: { look: "brand", line: `${brands.length} DESIGN.md files for AI tools`, stills: [], tone: { page: "#0b0b0c", ink: "#ffffff" }, swatch: ["stripe", "spotify", "figma", "airbnb", "linear", "notion"].flatMap((s) => getDesign(s)?.tone.mark ?? []) },
      markdown: page("# Brand styles", "How well known brands use colour, type and space, written down. Save one as `DESIGN.md` in your project and ask your AI tool to follow it.", ...groups.map((g) => `## [${g.title}](${abs(`/design/${g.id}`)}.md)\n\n${g.brands.map((b) => link(`/design/${b.slug}`, b.name, b.tagline)).join("\n")}`)),
      source: brands.map((b) => b.slug).join(), ld: [listOf("Brand styles", "/design", brands.map((b) => ({ name: b.name, path: `/design/${b.slug}` })))],
    },
    ...groups.map((g): Page => ({
      path: `/design/${g.id}`, map: "design", title: `${g.title} design systems as DESIGN.md`, heading: g.title, trail: [{ name: "Brand styles", path: "/design" }],
      description: fit(`Free DESIGN.md files for ${g.brands.slice(0, 5).map((b) => b.name).join(", ")}${g.brands.length > 5 ? " and more" : ""}.`, ["Colours, type and spacing your AI coding tool can follow.", "Plain text, ready to save."]),
      images: [], share: { look: "brand", line: `${g.brands.length} DESIGN.md files for AI tools`, stills: [], tone: { page: "#0b0b0c", ink: "#ffffff" }, swatch: g.brands.slice(0, 6).map((b) => getDesign(b.slug)!.tone.mark) },
      markdown: page(`# ${g.title} design systems`, g.brands.map((b) => link(`/design/${b.slug}`, b.name, b.tagline)).join("\n")),
      source: g.brands.map((b) => b.slug).join(), ld: [listOf(`${g.title} design systems`, `/design/${g.id}`, g.brands.map((b) => ({ name: b.name, path: `/design/${b.slug}` })))],
    })),
    ...brands.map((b): Page => {
      const d = getDesign(b.slug)!, path = `/design/${b.slug}`, group = groups.find((g) => g.title === b.category);
      return {
        path, map: "design", title: `${b.name} design system: colours, fonts, DESIGN.md`, heading: b.name,
        description: fit(b.tagline, [`The ${b.name} colours, type and spacing as a free DESIGN.md.`, "Made for AI coding tools.", "Copy or download it."]),
        trail: [{ name: "Brand styles", path: "/design" }, ...(group ? [{ name: group.title, path: `/design/${group.id}` }] : [])],
        images: [], share: { look: "brand", line: "Colours, type and spacing as DESIGN.md", stills: [], tone: d.colors.length ? { page: d.tone.page, ink: d.tone.ink } : { page: "#0b0b0c", ink: "#ffffff" }, swatch: d.colors.length ? d.swatch : [...new Set(d.body.match(/#[0-9a-f]{6}\b/gi)?.map((c) => c.toLowerCase()))] },
        markdown: page(`# ${b.name} design system`, `> ${b.tagline}`, `Written from the public look of ${b.name} for reference. Not affiliated with or endorsed by ${b.name}. Save the original file as DESIGN.md: ${SITE_URL}/design-md/${b.slug}.md`, d.colors.length > 0 && `## Palette\n\n${d.colors.map((c) => `- ${c.key}: \`${c.value}\``).join("\n")}`, d.body.trim()),
        source: d.body + b.tagline,
        ld: [{ "@type": "TechArticle", "@id": abs(path), headline: `${b.name} design system`, description: b.tagline, url: abs(path), about: { "@type": "Brand", name: b.name }, author: ORG, publisher: ORG, image: `${SITE_URL}/og${path}.jpg`, isAccessibleForFree: true, dateModified: "modified" }],
      };
    }),
  ];

  const hand = (path: string, file: string, title: string, heading: string, description: string): Page => ({
    path, map: "pages", title, heading, description, trail: [], images: [], share: { look: "wall", line: "quarryui.tech", stills: wall },
    source: readFileSync(/* turbopackIgnore: true */ file, "utf8"), ld: [{ "@type": "WebPage", "@id": abs(path), name: title, url: abs(path), isPartOf: { "@id": `${SITE_URL}/#website` } }],
  });

  return [
    home,
    ...(Object.keys(SECTIONS) as Owner[]).flatMap((o) => [sectionPage(o), ...kindPages(o), ...itemsOf(o).map(itemPage)]),
    ...design,
    ...docs.map((d): Page => ({
      path: `/docs/${d.slug}`, map: "docs", title: `${d.title}: ${SITE_NAME} docs`, heading: d.title, description: fit(d.lead.replace(/`/g, ""), [`Part of the ${SITE_NAME} documentation.`, "Free React components and templates for shadcn."]), trail: [],
      images: [], share: { look: "wall", line: `${SITE_NAME} documentation`, stills: wall },
      markdown: page(`# ${d.title}`, `> ${d.lead}`, blocks(d.blocks)), source: JSON.stringify(d),
      ld: [{ "@type": "TechArticle", "@id": abs(`/docs/${d.slug}`), headline: d.title, description: d.lead, url: abs(`/docs/${d.slug}`), author: ORG, publisher: ORG, image: `${SITE_URL}/og/docs/${d.slug}.jpg`, isAccessibleForFree: true, dateModified: "modified" }],
    })),
    hand("/waitlist", "components/landing/coming-soon.tsx", "Quarry Pro waitlist", "Quarry Pro is being built", "Quarry Pro is on its way: bigger templates and more pieces from the makers of Quarry UI. Leave your email and hear about it first. The library stays free."),
    hand("/privacy", "app/privacy/page.tsx", "Privacy Policy", "Privacy Policy", `What ${SITE_NAME} collects when you visit, sign in or join the waiting list, who stores it, which cookies we set and how to have your data deleted.`),
    hand("/terms", "app/terms/page.tsx", "Terms of Service", "Terms of Service", `The rules for using the ${SITE_NAME} website and its MIT licensed components, templates and design briefs in personal and client projects.`),
  ];
}

let cache: Map<string, Page> | undefined;
export const getPages = () => [...(cache ??= new Map(build().map((p) => [p.path, p]))).values()];
const get = (path: string) => {
  getPages();
  const p = cache!.get(path);
  if (!p) throw new Error(`${path} is not in lib/pages.ts`);
  return p;
};

/** The address may change without the page changing, so it does not count. */
export const hashOf = (p: Page) => createHash("sha1").update(p.source.replaceAll(SITE_URL, "")).digest("hex").slice(0, 10);

/** When a page first appeared and when its content last changed. Kept in lib/lastmod.json, which the build updates. */
export function datesOf(p: Page) {
  const known = (dates as Record<string, { hash: string; published: string; modified: string }>)[p.path], today = new Date().toISOString().slice(0, 10);
  return { published: known?.published ?? today, modified: known?.hash === hashOf(p) ? known.modified : today };
}

export const shareImage = (path: string) => `${SITE_URL}/og${path === "/" ? "/home" : path}.jpg`;
export const markdownUrl = (path: string) => (path === "/" ? "/index.md" : `${path}.md`);

/** Everything that goes in the head of a page. */
export function seo(path: string): Metadata {
  const p = get(path), whole = p.title.includes(SITE_NAME) || p.title.length + BRAND.length > 62 ? p.title : p.title + BRAND;
  const image = { url: shareImage(path), width: 1200, height: 630, alt: `${p.heading}. ${p.share.line}` };
  return {
    title: { absolute: whole }, description: p.description,
    alternates: { canonical: abs(path), types: { "text/markdown": SITE_URL + markdownUrl(path) } },
    openGraph: { type: p.map === "docs" ? "article" : "website", siteName: SITE_NAME, locale: "en_US", url: abs(path), title: p.title, description: p.description, images: [image] },
    twitter: { card: "summary_large_image", title: p.title, description: p.description, images: [image] },
    robots: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  };
}

/** Structured data for a page: what it is, and the way to it. */
export function graphOf(path: string) {
  const p = get(path), when = datesOf(p);
  const fill = (n: Record<string, unknown>) => Object.fromEntries(Object.entries(n).map(([k, v]) => [k, v === "published" ? `${when.published}T00:00:00+00:00` : v === "modified" ? when.modified : v]));
  const crumbs = [{ name: "Home", path: "/" }, ...p.trail, { name: p.heading, path }];
  return {
    "@context": "https://schema.org",
    "@graph": [
      ...p.ld.map((n) => fill(n["@type"] === "SoftwareSourceCode" ? { ...n, datePublished: when.published, dateModified: when.modified } : n)),
      ...(path === "/" ? [] : [{ "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: abs(c.path) })) }]),
    ],
  };
}

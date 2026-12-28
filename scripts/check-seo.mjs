// Reads the built site the way a search engine does and lists what is missing. Run after `npm run build`.
import { existsSync, globSync, readFileSync } from "node:fs";

const SITE = "https://quarryui.tech";
const text = (s = "") => s.replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const pages = globSync("out/**/*.html").filter((f) => !/^out\/(preview|thumb|view|code|_next)\//.test(f) && !/(404|_not-found|out\/docs)\.html$/.test(f));
const rows = pages.map((file) => {
  const html = readFileSync(file, "utf8"), pick = (re) => text(html.match(re)?.[1]);
  return {
    path: "/" + file.slice(4, -5).replace(/^index$/, ""),
    title: pick(/<title>([^<]*)/),
    description: pick(/<meta name="description" content="([^"]*)/),
    canonical: pick(/<link rel="canonical" href="([^"]*)/),
    image: pick(/<meta property="og:image" content="([^"]*)/),
    ogUrl: pick(/<meta property="og:url" content="([^"]*)/),
    ogTitle: pick(/<meta property="og:title" content="([^"]*)/),
    noindex: /<meta name="robots" content="[^"]*noindex/.test(html),
    markdown: pick(/<link rel="alternate" type="text\/markdown"[^>]*href="([^"]*)/),
    h1: (html.match(/<h1[\s>]/g) ?? []).length,
    inMain: /<h1[\s>]/.test(html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "") && !/<div hidden="?[^>]*id="S:/.test(html),
    ld: [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map((m) => m[1]),
    words: html.replace(/<script.*?<\/script>|<style.*?<\/style>/gs, " ").replace(/<[^>]+>/g, " ").split(/\s+/).length,
    noAlt: (html.match(/<img(?![^>]*\balt=)[^>]*>/g) ?? []).length,
    links: [...html.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)].map((m) => m[1]),
  };
});
const problems = [], say = (p, m) => problems.push(`${p}  ${m}`);
const seen = { title: new Map(), description: new Map() };
for (const r of rows) {
  if (r.noindex) continue;
  if (!r.title) say(r.path, "no title"); else if (r.title.length > 65) say(r.path, `title is ${r.title.length} long: ${r.title}`);
  if (!r.description) say(r.path, "no description"); else if (r.description.length < 70 || r.description.length > 165) say(r.path, `description is ${r.description.length} long`);
  for (const k of ["title", "description"]) { if (seen[k].has(r[k])) say(r.path, `same ${k} as ${seen[k].get(r[k])}`); seen[k].set(r[k], r.path); }
  const want = r.path === "/" ? SITE : SITE + r.path;
  if (r.canonical.replace(/\/$/, "") !== want) say(r.path, `canonical is ${r.canonical || "missing"}`);
  if (r.ogUrl.replace(/\/$/, "") !== want) say(r.path, `og:url is ${r.ogUrl || "missing"}`);
  if (!r.image) say(r.path, "no share image"); else if (!existsSync("out" + new URL(r.image).pathname)) say(r.path, `share image does not exist: ${r.image}`);
  if (!r.inMain) say(r.path, "the content only appears once scripts run");
  if (!r.h1) say(r.path, "no h1 heading");
  if (!/^[A-Z0-9"“]/.test(r.description)) say(r.path, `description starts oddly: ${r.description.slice(0, 40)}`);
  if (!r.ld.length) say(r.path, "no structured data");
  for (const j of r.ld) try { JSON.parse(j); } catch { say(r.path, "broken structured data"); }
  if (r.noAlt) say(r.path, `${r.noAlt} pictures without alt`);
  if (!r.markdown) say(r.path, "no Markdown version"); else if (!existsSync("out" + new URL(r.markdown, SITE).pathname)) say(r.path, `Markdown does not exist: ${r.markdown}`);
}
const indexable = new Set(rows.filter((r) => !r.noindex).map((r) => r.path));
const maps = globSync("out/{sitemap.xml,sitemaps/*.xml}").map((f) => readFileSync(f, "utf8"));
const listed = new Set(maps.filter((m) => m.includes("<urlset")).flatMap((m) => [...m.matchAll(/<loc>([^<]+)<\/loc>/g)].map((x) => new URL(x[1]).pathname)));
for (const p of indexable) if (!listed.has(p)) say(p, "not in the sitemap");
for (const p of listed) if (!indexable.has(p)) say(p, "in the sitemap but not an indexable page");
const linked = new Set(rows.flatMap((r) => r.links.filter((l) => l !== r.path)));
for (const p of indexable) if (p !== "/" && !linked.has(p)) say(p, "no other page links here");
const kinds = {};
for (const p of problems) { const k = p.split("  ")[1].replace(/\d+/g, "N").replace(/(:| is https| as ).*/, ""); (kinds[k] ??= []).push(p); }
for (const [k, list] of Object.entries(kinds)) console.log(`${String(list.length).padStart(4)}  ${k}\n${list.slice(0, process.argv.includes("--all") ? 999 : 3).map((l) => "        " + l).join("\n")}`);
console.log(problems.length ? `\n${problems.length} things to fix on ${rows.length} pages.` : `All ${rows.length} pages are ready for search. ${listed.size} in the sitemap.`);
process.exit(problems.length ? 1 : 0);

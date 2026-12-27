// Turns the page list of lib/pages.ts into files for search engines and AI tools: the sitemaps and a Markdown copy of
// every page. Runs after `next build`.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://quarryui.tech").replace(/\/$/, "");
const pages = JSON.parse(readFileSync("out/seo.json", "utf8"));
const url = (path) => SITE + (path === "/" ? "/" : path);
const xml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const write = (file, text) => (mkdirSync(dirname(file), { recursive: true }), writeFileSync(file, text));

/** Seconds a film runs, read from its header. */
function seconds(file) {
  const b = readFileSync(file), at = b.indexOf("mvhd"), long = b[at + 4] === 1;
  return Math.round(long ? Number(b.readBigUInt64BE(at + 28)) / b.readUInt32BE(at + 24) : b.readUInt32BE(at + 20) / b.readUInt32BE(at + 16));
}

/** The words of a page written by hand, such as the privacy policy, taken from the finished page. */
function fromHtml(p) {
  const html = readFileSync(`out${p.path}.html`, "utf8"), main = html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? "";
  const body = (main.match(/<article[\s\S]*?<\/article>/)?.[0] ?? main)
    .replace(/<(script|style|svg|form|nav|aside|canvas)[\s\S]*?<\/\1>/g, "").replace(/<!--.*?-->/g, "")
    .replace(/<a [^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (_, h, t) => `[${t}](${h.startsWith("/") ? SITE + h : h})`)
    .replace(/<strong[^>]*>([\s\S]*?)<\/strong>/g, "**$1**").replace(/<h([1-4])[^>]*>([\s\S]*?)<\/h\1>/g, (_, n, t) => `\n\n${"#".repeat(n)} ${t}\n\n`)
    .replace(/<li[^>]*>/g, "\n- ").replace(/<\/(p|ul|ol|div|section|header)>/g, "\n\n").replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&#x27;|&rsquo;|’/g, "'").replace(/&ldquo;|&rdquo;|&quot;|[“”]/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return `${/^# /m.test(body) ? "" : `# ${p.heading}\n\n`}${body}\n`;
}

// A Markdown copy of each page, at the same address with .md behind it.
for (const p of pages) {
  const text = (p.markdown ?? fromHtml(p)).replace(/^(# .*)$/m, (h) => `${h}`);
  write(p.path === "/" ? "out/index.md" : `out${p.path}.md`, `---\ntitle: ${JSON.stringify(p.title)}\ndescription: ${JSON.stringify(p.description)}\nurl: ${url(p.path)}\nupdated: ${p.modified}\n---\n\n${text}`);
}

// One sitemap for each part of the site and an index over them, so Search Console shows how each part is doing. Only what
// search engines use is in there: the address, the day the content really changed, its pictures and its film.
const maps = Map.groupBy(pages, (p) => p.map), index = [];
for (const [name, list] of maps) {
  const entries = list.map((p) => {
    const images = p.images.filter((i) => existsSync(`out${i.split("?")[0]}`)).map((i) => `    <image:image><image:loc>${xml(SITE + i)}</image:loc></image:image>`);
    const film = p.film && [`    <video:video>`, `      <video:thumbnail_loc>${xml(SITE + p.images[0])}</video:thumbnail_loc>`, `      <video:title>${xml(p.heading)}</video:title>`, `      <video:description>${xml(p.description)}</video:description>`, `      <video:content_loc>${xml(SITE + p.film)}</video:content_loc>`, `      <video:duration>${seconds(`out${p.film}`)}</video:duration>`, `      <video:publication_date>${p.published}</video:publication_date>`, `      <video:family_friendly>yes</video:family_friendly>`, `    </video:video>`].join("\n");
    return [`  <url>`, `    <loc>${xml(url(p.path))}</loc>`, `    <lastmod>${p.modified}</lastmod>`, ...images, film, `  </url>`].filter(Boolean).join("\n");
  });
  const spaces = [`xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"`, entries.some((e) => e.includes("<image:")) && `xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"`, entries.some((e) => e.includes("<video:")) && `xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"`].filter(Boolean).join(" ");
  write(`out/sitemaps/${name}.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset ${spaces}>\n${entries.join("\n")}\n</urlset>\n`);
  index.push(`  <sitemap>\n    <loc>${SITE}/sitemaps/${name}.xml</loc>\n    <lastmod>${list.map((p) => p.modified).sort().at(-1)}</lastmod>\n  </sitemap>`);
}
write("out/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${index.join("\n")}\n</sitemapindex>\n`);

// Remember what each page looked like. A page only gets a new date when its content changes, never because of a build.
writeFileSync("lib/lastmod.json", `{\n${pages.map((p) => `  ${JSON.stringify(p.path)}: ${JSON.stringify({ hash: p.hash, published: p.published, modified: p.modified })}`).join(",\n")}\n}\n`);
console.log(`${pages.length} pages in ${maps.size} sitemaps, each with a Markdown copy`);

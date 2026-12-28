// Writes out/_redirects and out/_headers, the two files Cloudflare reads next to the pages.
import { readFileSync, writeFileSync } from "node:fs";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://quarryui.tech").replace(/\/$/, "");
const { items } = JSON.parse(readFileSync("registry.json", "utf8"));
const retired = JSON.parse(readFileSync("lib/retired.json", "utf8"));

// Every item has one address. A template, background or loader asked for under /components moves to its own section.
// Components that left the library land on the listing instead of a dead end.
const redirects = [
  ...["templates", "backgrounds", "loaders"].flatMap((section) => items.filter((i) => i.categories.includes(section)).map((i) => `/components/${i.name} /${section}/${i.name} 308`)),
  ...retired.map((name) => `/components/${name} /components 308`),
  "/templates/scroll-websites /templates 308",
  "/docs /docs/introduction 308",
  // Pages that became part of another one, with their Markdown copies.
  ...Object.entries({ "quick-start": "installation", "ai-prompts": "mcp", skills: "mcp", components: "theming", loaders: "theming" }).flatMap(([was, now]) => ["", ".md"].map((end) => `/docs/${was}${end} /docs/${now}${end} 308`)),
];

const forever = "Cache-Control: public, max-age=31536000, immutable";
const day = "Cache-Control: public, max-age=86400, stale-while-revalidate=604800";
// Installed items load their pictures from here until people host their own, so other sites may read them.
const anyone = "Access-Control-Allow-Origin: *";
const secure = [
  "X-Content-Type-Options: nosniff",
  "X-Frame-Options: SAMEORIGIN",
  "Referrer-Policy: strict-origin-when-cross-origin",
  "Permissions-Policy: camera=(), microphone=(), geolocation=()",
  "Strict-Transport-Security: max-age=31536000",
  "Cross-Origin-Opener-Policy: same-origin-allow-popups",
  // Nobody can frame the site, move its base address, run plugins or point its forms elsewhere.
  "Content-Security-Policy: base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'",
];

const rules = {
  // Pages are not listed: Cloudflare keeps them at the edge and browsers ask whether they changed, so a new version shows at once.
  "/*": secure,
  // These carry a fingerprint in their name or address.
  "/_next/static/*": [forever],
  "/thumbs/*": [forever],
  ...Object.fromEntries(["films", "backgrounds", "footers", "heroes"].map((d) => [`/${d}/*`, [day, anyone]])),
  ...Object.fromEntries(["img", "brand", "demo"].map((d) => [`/${d}/*`, [day]])),
  "/design-md/*": [day, "X-Robots-Tag: noindex", "! Link"],
  "/r/*": ["Cache-Control: public, max-age=300, stale-while-revalidate=86400", anyone],
  "/code/*": ["Content-Type: text/html; charset=utf-8", "X-Robots-Tag: noindex", "Cache-Control: public, max-age=300, stale-while-revalidate=86400"],
  "/preview/*": ["X-Robots-Tag: noindex"],
  "/thumb/*": ["X-Robots-Tag: noindex"],
  "/view/*": ["X-Robots-Tag: noindex"],
  "/og/*": [day],
  // The Markdown copy of a page points at the page itself, so search engines count the two as one.
  "/*.md": ["Content-Type: text/markdown; charset=utf-8", `Link: <${SITE}/:splat>; rel="canonical"`],
  "/index.md": ["! Link", `Link: <${SITE}/>; rel="canonical"`],
  // The parts Next loads while you click around are not pages.
  "/*.txt": ["X-Robots-Tag: noindex"],
};

writeFileSync("out/_redirects", redirects.join("\n") + "\n");
writeFileSync("out/_headers", Object.entries(rules).map(([path, lines]) => `${path}\n${lines.map((l) => `  ${l}`).join("\n")}`).join("\n\n") + "\n");
console.log(`${redirects.length} redirects, ${Object.keys(rules).length} header rules`);

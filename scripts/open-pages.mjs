// Opens every page in the sitemap and every install file, and fails if one of them does not answer.
// node scripts/open-pages.mjs http://localhost:3000
const base = process.argv[2] ?? "http://localhost:3000";

for (let i = 0; ; i++) {
  if (await fetch(base).then((r) => r.ok, () => false)) break;
  if (i === 60) throw new Error(`Nothing answered at ${base}`);
  await new Promise((r) => setTimeout(r, 500));
}

const locs = async (path) => [...(await (await fetch(base + path)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const maps = await locs("/sitemap.xml");
const pages = (await Promise.all(maps.map(locs))).flat();
const { items } = await (await fetch(`${base}/r/registry.json`)).json();
const paths = [...maps, ...pages, ...pages.map((p) => (p === "/" ? "/index.md" : `${p}.md`)), ...pages.map((p) => `/og${p === "/" ? "/home" : p}.jpg`), ...items.map((i) => `/r/${i.name}.json`), "/llms.txt", "/llms-full.txt"];
const total = paths.length;

const broken = [];
await Promise.all(
  Array.from({ length: 12 }, async () => {
    for (let path; (path = paths.pop()); ) {
      const status = await fetch(base + path).then(async (r) => (await r.arrayBuffer(), r.status), (e) => e.message);
      if (status !== 200) broken.push(`${status}  ${path}`);
    }
  }),
);
console.log(broken.length ? `${broken.length} of ${total} did not open:\n${broken.join("\n")}` : `All ${total} addresses open.`);
process.exit(broken.length ? 1 : 0);

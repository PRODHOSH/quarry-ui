// Tells Bing, Yandex and the other IndexNow search engines which pages changed today. Google finds them by the sitemap.
// Runs at the end of `npm run deploy`. Pass --all to send every page once.
import { readFileSync } from "node:fs";

const SITE = "https://quarryui.tech", KEY = "aa2d7b5aae6cf5eed5d821d412f66855", today = new Date().toISOString().slice(0, 10);
const changed = Object.entries(JSON.parse(readFileSync("lib/lastmod.json", "utf8"))).filter(([, d]) => process.argv.includes("--all") || d.modified === today).map(([path]) => SITE + path);
if (!changed.length) console.log("No page changed today.");
else {
  const res = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" }, body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: changed }) }).catch((e) => ({ status: e.message }));
  // A search engine being away is no reason to fail a deploy.
  console.log(res.status === 200 || res.status === 202 ? `Told search engines about ${changed.length} pages.` : `IndexNow answered ${res.status}. Run it again later with: npm run indexnow`);
}

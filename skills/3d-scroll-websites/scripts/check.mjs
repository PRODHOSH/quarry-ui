// The final check. Run it on the built site: node check.mjs outFolder url [url ...]
// Writes one picture per page (phone menu, reduced motion, no WebGL). Look at them: the script can't judge beauty.
// Many pages? Start two of these at once with half the pages each.
import fs from "node:fs";
import sharp from "sharp";
import { jump, launch, ready, wait } from "./chrome.mjs";
const [out, ...urls] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const phone = { width: 390, height: 844 }, small = (s) => sharp(s).resize(48, 104).removeAlpha().raw().toBuffer();
const difference = async (a, b) => { const [x, y] = await Promise.all([small(a), small(b)]); return x.reduce((n, v, i) => n + Math.abs(v - y[i]), 0) / x.length; };
const withGpu = await launch(), without = await launch(false);
let failed = 0;
for (const url of urls) {
  const name = new URL(url).pathname.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "home", shots = [], problems = new Set(), notes = [];
  const must = (ok, text) => { if (!ok) problems.add(text); };

  const page = await withGpu.newPage();
  page.on("pageerror", (e) => problems.add("page error: " + e.message));
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && problems.add("console: " + m.text().slice(0, 300)));
  page.on("response", (r) => r.status() >= 400 && !r.url().includes("/_vercel/") && problems.add(`${r.status()} ${r.url()}`));
  await page.setViewport({ ...phone, isMobile: true, hasTouch: true });
  await page.goto(url, { waitUntil: "load" });
  must(await ready(page), "the film never started");
  await wait(800);
  const first = await page.screenshot();
  await jump(page, 0.6); await wait(900);
  must((await difference(first, await page.screenshot())) > 1, "scrolling does not change the picture");
  await jump(page, 0); await wait(1600);
  const back = await difference(first, await page.screenshot());
  notes.push(`scroll back ${back.toFixed(1)}`); // ambient motion gives a few points
  must(back < 20, "scrolling back up does not return to the first frame");
  must((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "the page scrolls sideways on a phone");
  must((await page.$$("h1")).length === 1, "there should be exactly one h1");
  const broken = await page.$$eval('a[href^="#"]', (l) => [...new Set(l.map((a) => a.getAttribute("href")))].filter((h) => h.length < 2 || !document.getElementById(h.slice(1))));
  must(!broken.length, "links to nowhere: " + broken.join(" "));
  const menu = await page.$('button[aria-label="Open menu"]');
  if (menu) {
    await menu.tap(); await wait(500); shots.push(await page.screenshot());
    const link = await page.$("dialog[open] a[href^='#']");
    must(link, "the phone menu did not open");
    if (link) {
      const id = await link.evaluate((a) => { a.click(); return a.getAttribute("href").slice(1); });
      await wait(1500);
      const [open, top] = await page.evaluate((id) => [!!document.querySelector("dialog[open]"), document.getElementById(id)?.getBoundingClientRect().top], id);
      must(!open, "the phone menu stays open after a tap");
      must(top > -5 && top < 200, `the menu link lands ${Math.round(top)}px from the top`);
    }
  } else notes.push("no phone menu found");
  await page.close();

  const calm = await withGpu.newPage();
  await calm.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await calm.setViewport(phone); await calm.goto(url, { waitUntil: "load" }); await ready(calm);
  await jump(calm, 0.3); await wait(900);
  const one = await calm.screenshot(); await wait(800);
  const two = await calm.screenshot(); shots.push(two);
  const moved = await difference(one, two);
  must(moved < 0.3, `still moving with reduced motion (${moved.toFixed(2)})`);
  await calm.close();

  const plain = await without.newPage();
  await plain.setViewport(phone); await plain.goto(url, { waitUntil: "load" }); await wait(2000); shots.push(await plain.screenshot());
  const [height, stacked, headline] = await plain.evaluate(() => {
    const seen = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== "hidden" && s.display !== "none" && +s.opacity > 0.05 && r.width > 4 && r.height > 4; };
    return [document.querySelector("main section").offsetHeight, [...document.querySelectorAll("[data-beat]")].filter(seen).length, [...document.querySelectorAll("main section:first-child :is(h1, h2)")].some((e) => seen(e) || [...e.children].some(seen))];
  });
  must(height <= phone.height * 1.1, "without WebGL the empty film is still " + height + "px tall");
  must(stacked <= 1, `without WebGL ${stacked} blocks of words lie on top of each other`);
  must(headline, "without WebGL there is no visible headline");
  await plain.close();

  await sharp({ create: { width: 270 * shots.length, height: 563, channels: 3, background: "#fff" } })
    .composite(await Promise.all(shots.map(async (s, i) => ({ input: await sharp(s).resize(260, 563).toBuffer(), left: i * 270, top: 0 })))).jpeg({ quality: 88 }).toFile(`${out}/${name}.jpg`);
  console.log(`${problems.size ? "FAIL" : "ok  "} ${name}  (${notes.join(", ")})`);
  for (const p of problems) console.log("     - " + p);
  if (problems.size) failed++;
}
await Promise.all([withGpu.close(), without.close()]);
console.log(failed ? `${failed} of ${urls.length} need work` : `all ${urls.length} passed. Now look at the pictures in ${out}`);
process.exitCode = failed ? 1 : 0;

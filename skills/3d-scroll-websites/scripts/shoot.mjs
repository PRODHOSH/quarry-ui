// Screenshots along the page on one sheet, plus frames per second and sideways overflow.
//   node shoot.mjs url out.jpg "0,0.2,0.5,1,y9000,end" [width=1440] [height=900] [columns=3]
// 0 to 1 is a film position, y9000 is pixels from the top, end is the bottom of the page.
import sharp from "sharp";
import { jump, launch, ready, wait } from "./chrome.mjs";
const [url, out, list, w = 1440, h = 900, cols = 3] = process.argv.slice(2);
const phone = +w < 700, browser = await launch(), page = await browser.newPage(), logs = new Set();
await page.setViewport({ width: +w, height: +h, isMobile: phone, hasTouch: phone });
page.on("console", (m) => ["error", "warn"].includes(m.type()) && logs.add(`${m.type()}: ${m.text().slice(0, 600)}`));
page.on("pageerror", (e) => logs.add("page error: " + e.message));
await page.goto(url, { waitUntil: "load", timeout: 60000 });
if (!(await ready(page))) logs.add("the film never started");
const shots = [];
for (const s of list.split(",")) {
  if (s === "end" || s[0] === "y") await page.evaluate((s) => scrollTo({ top: s === "end" ? document.body.scrollHeight : +s.slice(1), behavior: "instant" }), s);
  else await jump(page, +s);
  await wait(1000);
  shots.push(await page.screenshot());
}
await jump(page, 0); await wait(300);
const fps = await page.evaluate(() => new Promise((done) => { let n = 0; const t = performance.now(); const f = () => { scrollBy(0, 40); n++; if (performance.now() - t < 2500) requestAnimationFrame(f); else done(Math.round((n * 1000) / (performance.now() - t))); }; f(); }));
const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const C = Math.min(+cols, shots.length), W = phone ? 300 : 640, H = Math.round((W * h) / w);
await sharp({ create: { width: W * C, height: H * Math.ceil(shots.length / C), channels: 3, background: "#777" } })
  .composite(await Promise.all(shots.map(async (s, i) => ({ input: await sharp(s).resize(W, H).toBuffer(), left: (i % C) * W, top: Math.floor(i / C) * H })))).jpeg({ quality: 88 }).toFile(out);
console.log(`fps ${fps}, sideways overflow ${over}px, sheet ${out}`);
for (const l of logs) console.log(l);
await browser.close();

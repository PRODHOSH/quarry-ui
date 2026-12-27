// The film's own first frame, without words, so nothing jumps when the film takes over: node poster.mjs url out.webp [width=1600] [height=1000] [position=0]
import sharp from "sharp";
import { jump, launch, ready, wait } from "./chrome.mjs";
const [url, out, w = 1600, h = 1000, p = 0] = process.argv.slice(2);
const browser = await launch(), page = await browser.newPage();
await page.setViewport({ width: +w, height: +h });
await page.goto(url, { waitUntil: "load" });
if (!(await ready(page))) { console.error("the film never started"); process.exit(1); }
await page.addStyleTag({ content: "nextjs-portal, header { display: none !important } main section:first-child canvas ~ * { visibility: hidden !important }" });
await jump(page, +p); await wait(1500);
await sharp(await page.screenshot()).webp({ quality: 80 }).toFile(out);
console.log("wrote", out);
await browser.close();

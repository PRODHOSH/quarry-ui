// Sets the real headline in several fonts, so you choose with your eyes: node fonts.mjs out.jpg "Board at nine" "Corvelle" "€68 or 21:04" ground ink "Rozha One" "Limelight" "Gloock"
// Colours without #, for example 090e12 f3e9d7. Every font has to exist on Google Fonts. A name is marked when it does not.
import { launch, wait } from "./chrome.mjs";
const [out, line, brand, facts, ground, ink, ...fonts] = process.argv.slice(2);
if (!fonts.length) { console.error('usage: node fonts.mjs out.jpg "headline" "brand" "prices and times" ground ink "Font One" "Font Two"'); process.exit(1); }
const safe = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const found = await Promise.all(fonts.map((f) => fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(f).replace(/%20/g, "+")}`).then((r) => r.ok, () => false)));
const browser = await launch(), page = await browser.newPage();
await page.setViewport({ width: 1500, height: 300 });
await page.setContent(`${fonts.filter((_, i) => found[i]).map((f) => `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(f).replace(/%20/g, "+")}">`).join("")}
<style>body{margin:0;background:#${ground};color:#${ink};display:grid;grid-template-columns:1fr 1fr;align-content:start}div{padding:34px 40px}small{font:15px system-ui;opacity:.75}h1{font-weight:400;font-size:84px;line-height:.98;margin:14px 0 18px;text-wrap:balance}p{font-size:30px;margin:0}</style>
${fonts.map((f, i) => `<div style="font-family:'${safe(f)}'"><small>${safe(f)}${found[i] ? "" : " (NOT FOUND)"}</small><h1>${safe(line)}</h1><p>${safe(brand)} &nbsp; ${safe(facts)}</p></div>`).join("")}`, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready); await wait(400);
await page.screenshot({ path: out, type: "jpeg", quality: 88, fullPage: true });
await browser.close();
console.log("wrote", out, found.every(Boolean) ? "" : "not found: " + fonts.filter((_, i) => !found[i]).join(", "));

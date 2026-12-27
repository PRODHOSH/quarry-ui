// Draws the picture that shows when a page is shared, one for every page in lib/pages.ts. Runs after `next build`.
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname } from "node:path";
import { ImageResponse } from "next/og.js";
import sharp from "sharp";

const W = 1200, H = 630, DARK = "#0b0b0c";
const only = process.argv[2];
const pages = JSON.parse(readFileSync("out/seo.json", "utf8")).filter((p) => !only || only.split(",").includes(p.path));
const fonts = [{ name: "F", data: readFileSync("scripts/og/Figtree-500.ttf"), weight: 500, style: "normal" }];
const logos = Object.fromEntries(await Promise.all([["light", "logo"], ["dark", "logo-black"]].map(async ([k, f]) => [k, `data:image/png;base64,${(await sharp(`public/brand/${f}.png`).resize({ width: 420 }).png().toBuffer()).toString("base64")}`])));
const el = (type, style, children, props) => ({ type, props: { style: { display: "flex", ...style }, children, ...props } });
const bright = (hex) => [1, 3, 5].reduce((n, i, k) => n + parseInt(hex.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][k], 0) > 140;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** How different two colours are. */
const far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
const file = (still) => `public${still.split("?")[0]}`;

/** A picture cut to size with round corners and a hairline round it. `close` goes nearer, for things as small as a loader. */
async function card(still, w, h, r = 18, close = false) {
  const mask = Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}"/></svg>`);
  const line = Buffer.from(`<svg width="${w}" height="${h}"><rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="${r - 0.75}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1.5"/></svg>`);
  return sharp(await (close ? sharp(file(still)).extract({ left: 250, top: 156, width: 400, height: 250 }) : sharp(file(still))).resize(w, h, { fit: "cover" }).composite([{ input: line }]).png().toBuffer()).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
}
/** Sharp wants every layer inside the frame, so what hangs over the edge is cut first. */
async function place(input, x, y) {
  const { width, height } = await sharp(input).metadata(), left = Math.max(0, x), top = Math.max(0, y);
  const w = Math.min(W, x + width) - left, h = Math.min(H, y + height) - top;
  return { input: await sharp(input).extract({ left: left - x, top: top - y, width: w, height: h }).toBuffer(), left, top };
}

const cards = new Map(), cached = (...a) => cards.get(a.join()) ?? cards.set(a.join(), card(...a)).get(a.join());

async function draw(p) {
  const { look, line, stills, tone, swatch = [] } = p.share, page = tone?.page ?? DARK, ink = tone?.ink ?? "#ffffff", layers = [];
  let room = 420;
  if (look === "split") {
    const film = p.map === "templates";
    layers.push(await place(await cached(stills[0], film ? 889 : 800, 500, 22, p.map === "loaders"), 480, 65));
    room = 372;
  } else if (look === "wall") {
    const w = 352, h = 220, gap = 18, two = [520, 520 + w + gap], start = [-62, -172];
    for (let c = 0; c < 2; c++) for (let r = 0; r < 4; r++) {
      const y = start[c] + r * (h + gap), at = (c + r * 2) % stills.length;
      if (y < H) layers.push(await place(await cached(stills[at], w, h, 16), two[c], y));
    }
    room = 400;
  } else {
    const list = swatch.filter((c) => far(c, page) > 48).filter((c, i, all) => all.findIndex((o) => far(o, c) < 24) === i).slice(0, 6), x0 = 760, w = (W - x0) / Math.max(1, list.length);
    if (list.length) layers.push({ input: Buffer.from(`<svg width="${W - x0}" height="${H}">${list.map((c, i) => `<rect x="${i * w}" width="${w + 1}" height="${H}" fill="${c}"/>`).join("")}</svg>`), left: x0, top: 0 });
    room = 620;
  }
  const words = p.path === "/" ? "Moving parts for React websites" : p.map === "docs" || look !== "wall" ? p.heading : p.title.replace(/ \|.*/, "");
  const longest = Math.max(...words.split(" ").map((x) => x.length));
  const size = Math.min(look === "brand" ? 92 : words.length > 26 ? 50 : 62, Math.floor(room / (longest * 0.56)));
  const text = new ImageResponse(
    el("div", { width: W, height: H, flexDirection: "column", justifyContent: "space-between", padding: "62px 0 60px 64px", fontFamily: "F", color: ink }, [
      el("img", {}, undefined, { src: bright(ink) ? logos.light : logos.dark, width: 196, height: 44 }),
      el("div", { flexDirection: "column", width: room }, [
        el("div", { fontSize: size, lineHeight: 1.04, letterSpacing: -size * 0.032 }, words),
        el("div", { marginTop: 20, fontSize: 25, lineHeight: 1.36, opacity: 0.72, maxWidth: Math.min(room, 460) }, line),
      ]),
    ]),
    { width: W, height: H, fonts },
  );
  layers.push({ input: Buffer.from(await text.arrayBuffer()), left: 0, top: 0 });
  const out = `out/og${p.path === "/" ? "/home" : p.path}.jpg`;
  mkdirSync(dirname(out), { recursive: true });
  await sharp({ create: { width: W, height: H, channels: 3, background: page } }).composite(layers).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
}

const queue = [...pages];
await Promise.all(Array.from({ length: 6 }, async () => { for (let p; (p = queue.shift()); ) await draw(p).catch((e) => { throw new Error(`${p.path}: ${e.message}`); }); }));
if (!only) rmSync("out/seo.json");
console.log(`${pages.length} share pictures`);

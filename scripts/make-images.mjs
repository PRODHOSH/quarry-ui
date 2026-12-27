// Writes the sizes next/image asks for (see lib/image-loader.ts) into out/img, so nothing is resized during a visit.
import { mkdirSync, readdirSync } from "node:fs";
import { dirname } from "node:path";
import sharp from "sharp";

const WIDTHS = [160, 320, 640, 1080, 1600];
const sources = ["brand/logo.png", ...readdirSync("public/backgrounds/living").filter((f) => f.endsWith(".webp") && !f.endsWith("-map.webp")).map((f) => `backgrounds/living/${f}`)];

await Promise.all(
  sources.flatMap((src) =>
    WIDTHS.map((width) => {
      const file = `out/img/${src.replace(/\.\w+$/, "")}-${width}.webp`;
      mkdirSync(dirname(file), { recursive: true });
      return sharp(`public/${src}`).resize({ width, withoutEnlargement: true }).webp({ quality: 80, alphaQuality: 90 }).toFile(file);
    }),
  ),
);
console.log(`${sources.length} pictures in ${WIDTHS.length} sizes`);

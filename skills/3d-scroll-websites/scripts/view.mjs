// Contact sheet, to look at many pictures at once: node view.mjs out.jpg columns width a.png b.png ...
import sharp from "sharp";
const [out, cols, w, ...files] = process.argv.slice(2), C = +cols, W = +w;
const tiles = await Promise.all(files.map((f) => sharp(f).resize({ width: W }).flatten({ background: "#777" }).toBuffer({ resolveWithObject: true })));
const H = Math.max(...tiles.map((t) => t.info.height));
await sharp({ create: { width: W * C, height: H * Math.ceil(files.length / C), channels: 3, background: "#777" } })
  .composite(tiles.map((t, i) => ({ input: t.data, left: (i % C) * W, top: Math.floor(i / C) * H }))).jpeg({ quality: 88 }).toFile(out);
console.log("wrote", out);

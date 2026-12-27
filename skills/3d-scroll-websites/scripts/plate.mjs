// Turns a room picture into a picture plus real distances, for createDepthWalk.
//   node plate.mjs outDir horizon green(0|1) in.png name [eye=1.5] [near far]
// horizon: height of the vanishing point in the picture, 0 top to 1 bottom. green 1: cut out pure green windows.
// eye: camera height in metres. The floor in the middle of the picture is used to find real distances, so if no
// floor is visible there, give the nearest and farthest distance in metres instead.
// Writes name.webp and name.bin (640 x 360, uint16, 1 / distance, bottom row first). Copy the printed scale into the code.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { env, pipeline, RawImage } from "@huggingface/transformers";
import sharp from "sharp";
const [outDir, horizon, key, input, name, eye = "1.5", near, far] = process.argv.slice(2);
if (!name) { console.error("usage: node plate.mjs outDir horizon green(0|1) in.png name [eye] [near far]"); process.exit(1); }
const HOR = +horizon, TAN = Math.tan((25 * Math.PI) / 180), W = 640, H = 360;
fs.mkdirSync(outDir, { recursive: true });
const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
if (Math.abs(info.width / info.height - 16 / 9) > 0.03) console.warn(`The picture is ${info.width}x${info.height}. The depth walk expects 16:9, so crop it first.`);
if (key === "1") for (let o = 0; o < data.length; o += 4) {
  const m = Math.max(data[o], data[o + 2]), k = (data[o + 1] - m) / 255, a = 1 - Math.min(1, Math.max(0, (k - 0.1) / 0.38));
  if (data[o + 1] > m) data[o + 1] = m;
  data[o + 3] = Math.round(255 * a);
  if (a === 0) { data[o] = 20; data[o + 1] = 22; data[o + 2] = 30; }
}
await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).webp({ quality: 88, alphaQuality: 90, smartSubsample: true }).toFile(`${outDir}/${name}.webp`);
// The depth model is about 370 MB. It is kept in one place, so it downloads once per computer.
env.cacheDir = path.join(os.homedir(), ".cache", "scroll-film-tools");
if (!fs.existsSync(env.cacheDir)) console.log("Downloading the depth model once, about 370 MB. This can take a few minutes.");
const model = await pipeline("depth-estimation", "onnx-community/depth-anything-v2-base", { dtype: "fp32" });
const { predicted_depth: d } = await model(await RawImage.read(input));
const [h, w] = d.dims.slice(-2), s = new Float32Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) s[y * W + x] = d.data[Math.min(h - 1, Math.floor(((y + 0.5) / H) * h)) * w + Math.min(w - 1, Math.floor(((x + 0.5) / W) * w))];
let a, b;
if (near && far) {
  let lo = Infinity, hi = -Infinity;
  for (const v of s) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  a = (1 / +near - 1 / +far) / (hi - lo); b = 1 / +far - a * lo;
} else {
  // On a flat floor, 1 / distance grows evenly below the horizon. Fit the model's numbers to that line.
  let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let y = Math.floor((HOR + 0.22) * H); y < H - 4; y++) for (let x = Math.floor(W * 0.47); x < W * 0.53; x++) {
    const X = s[y * W + x], Y = ((y / H - HOR) * 2 * TAN) / +eye;
    n++; sx += X; sy += Y; sxx += X * X; sxy += X * Y;
  }
  a = (n * sxy - sx * sy) / (n * sxx - sx * sx); b = (sy - a * sx) / n;
}
if (!(a > 0)) { console.error("The floor could not be measured. Give near and far distances instead, for example: ... 1.5 1.2 14"); process.exit(1); }
const inv = s.map((v) => Math.max(0.02, a * v + b));
let max = 0.1; for (const v of inv) max = Math.max(max, v); max *= 1.02;
const out = new Uint16Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) out[(H - 1 - y) * W + x] = Math.min(65535, Math.round((inv[y * W + x] / max) * 65535));
fs.writeFileSync(`${outDir}/${name}.bin`, Buffer.from(out.buffer));
const at = (u, v) => (1 / inv[Math.floor(v * (H - 1)) * W + Math.floor(u * (W - 1))]).toFixed(1) + " m";
console.log(`${name}: scale ${max.toFixed(4)} | centre ${at(0.5, HOR)}, floor ${at(0.5, 0.98)}, left wall ${at(0.02, 0.5)}, right wall ${at(0.98, 0.5)}`);

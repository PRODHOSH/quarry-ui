// Cuts a sheet of cut-outs into an even atlas: node cells.mjs in.png out.webp columns rows [cell=512] [margin=24] [background]
// background: for tools that cannot make a clear background, the flat colour you asked for, such as ff00ff or 00ff00.
// Finds each object by its outline, so it still works when one leans over the grid line, and spreads the edge
// colour under the clear pixels, so there is no dark or white rim in WebGL.
import sharp from "sharp";
const [input, out, cols, rows, cell = 512, margin = 24, flat] = process.argv.slice(2);
const C = +cols, R = +rows, S = +cell, M = +margin;
const { data: px, info: { width: W, height: H } } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
if (flat) {
  // Soft key on the difference between the background's strong channels and its weak ones, then take the spill out.
  const c = [0, 2, 4].map((i) => parseInt(flat.slice(i, i + 2), 16)), strong = [0, 1, 2].filter((i) => c[i] > 127), weak = [0, 1, 2].filter((i) => c[i] <= 127);
  if (!strong.length || !weak.length) { console.error("Use a pure colour such as ff00ff or 00ff00"); process.exit(1); }
  for (let o = 0; o < px.length; o += 4) {
    const hi = Math.min(...strong.map((i) => px[o + i])), lo = Math.max(...weak.map((i) => px[o + i])), k = (hi - lo) / 255;
    px[o + 3] = Math.round(px[o + 3] * (1 - Math.min(1, Math.max(0, (k - 0.12) / 0.5))));
    if (k > 0) for (const i of strong) px[o + i] = Math.max(lo, px[o + i] - (hi - lo));
  }
}
if (px[3] > 10) console.warn("The top left pixel is not clear. Is the background really transparent?");
const label = new Int32Array(W * H), parts = [];
for (let s = 0; s < W * H; s++) {
  if (label[s] || px[s * 4 + 3] < 60) continue;
  const id = parts.length + 1, stack = [s], b = { x0: W, y0: H, x1: 0, y1: 0, n: 0 };
  label[s] = id;
  while (stack.length) {
    const i = stack.pop(), x = i % W, y = (i / W) | 0;
    b.n++; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1]) if (j >= 0 && !label[j] && px[j * 4 + 3] >= 60) { label[j] = id; stack.push(j); }
  }
  parts.push(b);
}
const home = parts.map((b) => (b.n < 200 ? -1 : Math.floor(((b.y0 + b.y1) / 2 / H) * R) * C + Math.floor(((b.x0 + b.x1) / 2 / W) * C)));
const atlas = Buffer.alloc(S * C * S * R * 4);
for (let k = 0; k < C * R; k++) {
  const mine = parts.filter((_, i) => home[i] === k);
  if (!mine.length) { console.warn(`cell ${k} is empty`); continue; }
  const x0 = Math.max(0, Math.min(...mine.map((b) => b.x0)) - 2), y0 = Math.max(0, Math.min(...mine.map((b) => b.y0)) - 2);
  const x1 = Math.min(W - 1, Math.max(...mine.map((b) => b.x1)) + 2), y1 = Math.min(H - 1, Math.max(...mine.map((b) => b.y1)) + 2);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, crop = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y + y0) * W + x + x0, o = (y * w + x) * 4;
    px.copy(crop, o, i * 4, i * 4 + 4);
    if (label[i] && home[label[i] - 1] !== k) crop[o + 3] = 0;
  }
  const z = (S - 2 * M) / Math.max(w, h), tw = Math.max(1, Math.round(w * z)), th = Math.max(1, Math.round(h * z));
  const small = await sharp(crop, { raw: { width: w, height: h, channels: 4 } }).resize(tw, th, { fit: "fill", kernel: "lanczos3" }).raw().toBuffer();
  const tile = Buffer.alloc(S * S * 4), ox = (S - tw) >> 1, oy = (S - th) >> 1;
  for (let y = 0; y < th; y++) small.copy(tile, ((y + oy) * S + ox) * 4, y * tw * 4, (y + 1) * tw * 4);
  const seen = new Uint8Array(S * S), queue = [];
  for (let i = 0; i < S * S; i++) if (tile[i * 4 + 3] > 150) { seen[i] = 1; queue.push(i); }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], x = i % S, y = (i / S) | 0;
    for (const j of [x > 0 ? i - 1 : -1, x < S - 1 ? i + 1 : -1, y > 0 ? i - S : -1, y < S - 1 ? i + S : -1]) if (j >= 0 && !seen[j]) { seen[j] = 1; tile.copy(tile, j * 4, i * 4, i * 4 + 3); queue.push(j); }
  }
  for (let y = 0; y < S; y++) tile.copy(atlas, ((Math.floor(k / C) * S + y) * S * C + (k % C) * S) * 4, y * S * 4, (y + 1) * S * 4);
}
await sharp(atlas, { raw: { width: S * C, height: S * R, channels: 4 } }).webp({ quality: 88, alphaQuality: 92, exact: true }).toFile(out);
console.log(`wrote ${out}: ${S * C}x${S * R}, ${new Set(home.filter((x) => x >= 0)).size} of ${C * R} cells filled`);

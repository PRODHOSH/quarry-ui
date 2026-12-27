import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createSurfaces, RECIPES, solid } from "@/lib/cinema/surfaces";
import { DRAW } from "@/lib/proofwell/data";

type P = [number, number];
export type Stroke = { pts: P[]; from: number; to: number; length: number; mesh: THREE.Mesh; shown: THREE.IUniform; lens: number[] };

const line = (a: P, b: P, n = 24): P[] => Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]);
const arc = (x: number, y: number, r: number, a0: number, a1: number, n = 40, ry = r): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [x + Math.cos(a) * r, y + Math.sin(a) * ry]; });

/** Handwriting, as the lines a hand would make. Each letter sits in a box one unit high. */
const GLYPH: Record<string, P[][]> = {
  a: [[...arc(0.28, 0.27, 0.24, 0.9, 6.6, 26, 0.27), ...line([0.52, 0.5], [0.52, 0.1], 8), ...arc(0.62, 0.1, 0.1, Math.PI, Math.PI * 1.7, 6)]],
  b: [[...line([0.08, 1], [0.08, 0.04], 14), ...arc(0.32, 0.27, 0.25, Math.PI, -Math.PI * 0.86, 28, 0.27)]],
  "+": [line([0.05, 0.42], [0.55, 0.42], 10), line([0.3, 0.68], [0.3, 0.16], 10)],
  "=": [line([0.05, 0.54], [0.58, 0.55], 10), line([0.05, 0.3], [0.58, 0.31], 10)],
  "9": [[...arc(0.28, 0.7, 0.22, 0.2, Math.PI * 2.05, 24, 0.25), ...line([0.5, 0.74], [0.4, 0.02], 12)]],
  "0": [arc(0.3, 0.48, 0.24, 1.8, 1.8 + Math.PI * 2.04, 30, 0.47)],
  "°": [arc(0.14, 0.9, 0.1, 0, Math.PI * 2.05, 14)],
};
const write = (text: string, x: number, y: number, s: number): P[][] => {
  const out: P[][] = [];
  for (const c of text) { if (c !== " ") for (const g of GLYPH[c]) out.push(g.map(([a, b]) => [x + (a + b * 0.12) * s, y + b * s])); x += (c === " " ? 0.28 : c === "°" ? 0.4 : 0.74) * s; }
  return out;
};

/** A pencil line: a thin ribbon on the paper with the grain of graphite in it. */
function ribbon(pts: P[], width: number, color: number, seed: number) {
  const n = pts.length, pos = new Float32Array(n * 6), at = new Float32Array(n * 4), nor = new Float32Array(n * 6), idx: number[] = [], lens = [0];
  for (let i = 1; i < n; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = lens[n - 1];
  pts.forEach(([x, y], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    const press = width * (0.82 + 0.26 * Math.sin(i * 0.37 + seed) + 0.12 * Math.sin(i * 1.3)) * Math.min(1, 0.45 + Math.min(lens[i], total - lens[i]) * 9);
    for (const [k, s] of [[0, 1], [1, -1]]) { pos.set([x + nx * press * s, 0.0035, -(y + ny * press * s)], (i * 2 + k) * 3); nor.set([0, 1, 0], (i * 2 + k) * 3); at.set([lens[i], s], (i * 2 + k) * 2); }
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setAttribute("aLine", new THREE.BufferAttribute(at, 2)); g.setIndex(idx);
  const shown = { value: 0 };
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.46, metalness: 0.15, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uShown = shown;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aLine; varying vec2 vLine; varying vec2 vPaper;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLine = aLine; vPaper = position.xz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vLine, vPaper; uniform float uShown;
      float gh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), f.x), mix(gh(i + vec2(0, 1)), gh(i + vec2(1, 1)), f.x), f.y); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>\nif (vLine.x > uShown) discard; float tooth = gn(vPaper * 150.) * .6 + gn(vPaper * 330.) * .4; float e = abs(vLine.y); diffuseColor.a *= smoothstep(1., .62, e + (tooth - .5) * .5) * smoothstep(.16 + e * .22, .5, tooth + .18);`);
  };
  const mesh = new THREE.Mesh(g, m);
  mesh.receiveShadow = true;
  return { mesh, shown, length: total, lens };
}

/** Everything on the desk: the sheet, the drawing and the pencil that makes it. */
export function createDesk(renderer: THREE.WebGLRenderer, small: boolean) {
  const root = new THREE.Group();
  const make = createSurfaces(renderer, small);
  const wood = make.make(RECIPES.planks);
  const paper = make.make({
    size: 2048, bump: 0.35,
    code: `
      float rule(float x, float n, float w) { float f = abs(fract(x * n + .5) - .5) / n; return smoothstep(w, w * .25, f); }
      float high(vec2 u) { return .5 + (fbm(u * 60., 60., 4) - .5) * .5 + (fbm(u * 300., 300., 2) - .5) * .5; }
      vec3 tint(vec2 u, float h) { vec3 c = vec3(.86, .83, .75) * (.95 + .08 * fbm(u * 8., 8., 4)); float a = max(rule(u.x, 20., .0011), rule(u.y, 20., .0011)) * .42, b = max(rule(u.x, 4., .0017), rule(u.y, 4., .0017)) * .62; float ink = max(a, b) * (.72 + .5 * fbm(u * 200., 200., 2)); return mix(c, vec3(.27, .47, .66), ink); }
      float rough(vec2 u, float h) { return .84 + .12 * h; }`,
  });

  const desk = new THREE.Mesh(new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), solid(wood, { color: 0xf2d6b4, weather: 0.3 }));
  const uv = desk.geometry.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 9, uv.getY(i) * 6);
  desk.position.y = -0.05;
  // A pad with a few sheets under the top one, not perfectly stacked.
  const sheet = new THREE.BoxGeometry(14.5, 0.012, 9.6);
  const under = new THREE.MeshStandardMaterial({ color: 0xe9e2d0, roughness: 0.95 });
  [0.03, -0.022, 0.012].forEach((r, i) => { const m = new THREE.Mesh(sheet, under); m.position.set(-1.3 + i * 0.03, -0.043 + i * 0.013, 0.2 + i * 0.02); m.rotation.y = r; m.castShadow = m.receiveShadow = true; root.add(m); });
  const page = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 9.6).rotateX(-Math.PI / 2).translate(-1.3, 0, 0.2), new THREE.MeshStandardMaterial({ ...paper, roughness: 1 }));
  const puv = page.geometry.attributes.uv as THREE.BufferAttribute, pos = page.geometry.attributes.position;
  for (let i = 0; i < puv.count; i++) puv.setXY(i, pos.getX(i) / 4, -pos.getZ(i) / 4);
  for (const m of [desk, page]) m.receiveShadow = true;
  root.add(desk, page);

  // The proof. Lead for the figure, red for the trick, blue and green for the two angles.
  const strokes: Stroke[] = [];
  let seed = 1;
  const draw = (lines: P[][], [from, to]: readonly [number, number], width = 0.02, color = 0x24262b) => {
    const parts = lines.map((pts) => ({ pts, ...ribbon(pts, width, color, seed++) }));
    const sum = parts.reduce((s, q) => s + q.length + 0.25, 0);
    let t = from;
    for (const q of parts) { const d = ((to - from) * (q.length + 0.25)) / sum; strokes.push({ ...q, from: t, to: t + d * 0.9 }); t += d; root.add(q.mesh); }
  };
  const R = 2, th = 1.1, A: P = [-R, 0], B: P = [R, 0], C: P = [Math.cos(th) * R, Math.sin(th) * R];
  const aL = th / 2, bR = (Math.PI - th) / 2;
  const hatch = (x: number, y: number, a0: number, a1: number, r: number): P[] => { const turn = Array.from({ length: 21 }, (_, i): P => { const a = a0 + ((a1 - a0) * i) / 20, d = i % 2 ? r * 0.94 : r * 0.24; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; }); return turn.slice(1).flatMap((q, i) => line(turn[i], q, 5)); };
  const mark = (p: P, q: P): P[] => { const x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (-(q[1] - p[1]) / l) * 0.11, ny = ((q[0] - p[0]) / l) * 0.11; return line([x - nx, y - ny], [x + nx, y + ny], 6); };
  const RED = 0xc4281b, BLUE = 0x1f5fae, GREEN = 0x1e7a48;
  draw([line([-2.32, 0.004], [2.34, -0.006], 50)], DRAW.base);
  draw([arc(0, 0, R, 0, Math.PI, 90)], DRAW.arc);
  draw([line(A, C, 40)], DRAW.left);
  draw([line(C, B, 30)], DRAW.right);
  draw([arc(0, 0, 0.045, 0, 6.4, 12), line([0, 0], C, 30)], DRAW.radius, 0.024, RED);
  draw([mark(A, [0, 0]), mark([0, 0], B), mark([0, 0], C)], DRAW.ticks, 0.02, RED);
  // Both triangles have two equal sides, so they have two equal angles.
  const down = Math.PI + th / 2;
  draw([hatch(A[0], A[1], 0, aL, 0.62), hatch(C[0], C[1], down, down + aL, 0.6), ...write("a", -1.2, 0.1, 0.3), ...write("a", 0.3, 1.02, 0.3)], DRAW.a, 0.017, BLUE);
  draw([hatch(B[0], B[1], Math.PI - bR, Math.PI, 0.52), hatch(C[0], C[1], down + aL, down + aL + bR, 0.52), ...write("b", 1.12, 0.12, 0.3), ...write("b", 0.98, 0.86, 0.3)], DRAW.b, 0.017, GREEN);
  { const u: P = [Math.cos(down), Math.sin(down)], v: P = [Math.cos(down + Math.PI / 2), Math.sin(down + Math.PI / 2)], s = 0.2; draw([[...line([C[0] + u[0] * s, C[1] + u[1] * s], [C[0] + (u[0] + v[0]) * s, C[1] + (u[1] + v[1]) * s], 6), ...line([C[0] + (u[0] + v[0]) * s, C[1] + (u[1] + v[1]) * s], [C[0] + v[0] * s, C[1] + v[1] * s], 6)]], DRAW.corner, 0.022); }
  draw(write("a + b = 90°", -1.5, -1.0, 0.52), DRAW.sum, 0.026);

  // The pencil. Its tip is at zero, so moving it means pointing at the paper.
  const pencil = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: 0xe0a01c, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.16 });
  const raw = solid(wood, { color: 0xf3cfa0, weather: 0.1 }), lead = new THREE.MeshStandardMaterial({ color: 0x202226, roughness: 0.34, metalness: 0.4 });
  const r = 0.13;
  const cone = new THREE.CylinderGeometry(r * 1.02, 0.036, 0.5, 48, 10).translate(0, 0.36, 0);
  // The paint ends in small scallops where the sharpener met the six flat sides.
  const body = new THREE.CylinderGeometry(r, r, 4.1, 48, 40, true).translate(0, 2.62, 0);
  const shape = (g: THREE.BufferGeometry, low: number) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), hex = Math.cos(Math.PI / 6) / Math.cos((((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3)) - Math.PI / 6), rad = Math.hypot(x, z); const k = Math.min(1, rad / r); const s = 1 + (hex - 1) * k * k; p.setX(i, x * s); p.setZ(i, z * s); if (p.getY(i) < low) p.setY(i, p.getY(i) - Math.cos(a * 6) * 0.034 + 0.01); } g.computeVertexNormals(); return g; };
  shape(body, 0.58); shape(cone, -1);
  const ferrule = new THREE.LatheGeometry([[0.128, 0], [0.139, 0.02], [0.139, 0.09], [0.127, 0.11], [0.139, 0.13], [0.127, 0.16], [0.139, 0.19], [0.139, 0.34], [0.131, 0.36], [0.139, 0.38], [0.134, 0.44]].map(([x, y]) => new THREE.Vector2(x, y)), 40).translate(0, 4.66, 0);
  const rubber = new THREE.LatheGeometry([[0.124, 0], [0.126, 0.2], [0.116, 0.27], [0.09, 0.31], [0, 0.325]].map(([x, y]) => new THREE.Vector2(x, y)), 32).translate(0, 5.08, 0);
  const tip = new THREE.LatheGeometry([[0, 0], [0.008, 0.004], [0.036, 0.112], [0.036, 0.13]].map(([x, y]) => new THREE.Vector2(x, y)), 20);
  const label = document.createElement("canvas");
  label.width = 1024; label.height = 64;
  const x = label.getContext("2d")!;
  x.fillStyle = "#1b1a17"; x.font = `900 46px ${getComputedStyle(document.querySelector("[data-site]") ?? document.body).getPropertyValue("--font-londrina") || "sans-serif"}`; x.textBaseline = "middle"; x.fillText("PROOFWELL   SLOW   HB", 20, 34);
  const stamp = new THREE.CanvasTexture(label);
  stamp.colorSpace = THREE.SRGBColorSpace; stamp.anisotropy = 8;
  const print = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.12), new THREE.MeshStandardMaterial({ map: stamp, transparent: true, roughness: 0.4 }));
  print.rotation.set(0, Math.PI / 6 + Math.PI / 3, Math.PI / 2, "YXZ");
  print.position.set(Math.sin(Math.PI / 2) * 0.1145, 3.2, 0);
  print.rotation.y = Math.PI / 2;
  for (const [g, m] of [[body, paint], [cone, raw], [tip, lead], [ferrule, new THREE.MeshStandardMaterial({ color: 0xcfd3d2, metalness: 1, roughness: 0.26 })], [rubber, new THREE.MeshStandardMaterial({ color: 0xd4766a, roughness: 0.85 })]] as const) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; pencil.add(o); }
  pencil.add(print);
  root.add(pencil);

  // Curls from the sharpener and a used eraser.
  const curl = (n: number) => { const s: THREE.BufferGeometry[] = []; const g = new THREE.PlaneGeometry(1, 0.17, 46, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getX(i) + 0.5, y = p.getY(i), a = t * (5 + n), rr = 0.09 + t * 0.15 + y * 0.35; p.setXYZ(i, Math.cos(a) * rr, 0.1 + y * 0.8 + t * 0.03, Math.sin(a) * rr); } g.computeVertexNormals(); s.push(g); return mergeGeometries(s)!; };
  [[3.3, 1.2, 0.4], [3.75, 1.65, 1.9], [2.9, 1.8, 3.2], [3.9, -2.9, 0.9]].forEach(([a, b, t], i) => { const m = new THREE.Mesh(curl(i % 3), new THREE.MeshStandardMaterial({ color: 0xe6bd8a, roughness: 0.8, side: THREE.DoubleSide })); m.position.set(a, 0.02, b); m.rotation.set(0.25, t, 0.3); m.castShadow = m.receiveShadow = true; root.add(m); });
  const eraser = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.3, 0.5, 8, 4, 6), new THREE.MeshStandardMaterial({ color: 0xf0ece2, roughness: 0.9 }));
  { const p = eraser.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), c = v.clone().clamp(new THREE.Vector3(-0.41, -0.09, -0.19), new THREE.Vector3(0.41, 0.09, 0.19)); v.sub(c).setLength(0.06).add(c); p.setXYZ(i, v.x, v.y, v.z); } eraser.geometry.computeVertexNormals(); }
  eraser.position.set(-3.9, 0.15, -2.6); eraser.rotation.y = 0.5;
  eraser.castShadow = eraser.receiveShadow = true;
  const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.315, 0.515), new THREE.MeshStandardMaterial({ color: 0x1f5fae, roughness: 0.7 }));
  sleeve.position.x = 0.12; sleeve.castShadow = true; eraser.add(sleeve);
  root.add(eraser);

  const spot = new THREE.Vector3();
  return {
    root, pencil,
    /** Draws everything up to film time `p` and says where the tip is. `lift` is how far it is off the paper. */
    draw(p: number, out: { at: THREE.Vector3; lift: number; busy: number }) {
      let last: Stroke | null = null, next: Stroke | null = null, now: Stroke | null = null;
      for (const s of strokes) {
        const t = THREE.MathUtils.clamp((p - s.from) / (s.to - s.from), 0, 1);
        s.shown.value = t * s.length + (t >= 1 ? 1 : 0);
        s.mesh.visible = t > 0;
        if (t >= 1) last = s; else if (t > 0) now = s; else if (!next) next = s;
      }
      const place = (s: Stroke, d: number, v: THREE.Vector3) => { let i = 1; while (i < s.lens.length - 1 && s.lens[i] < d) i++; const k = THREE.MathUtils.clamp((d - s.lens[i - 1]) / (s.lens[i] - s.lens[i - 1] || 1), 0, 1), a = s.pts[i - 1], b = s.pts[i]; return v.set(a[0] + (b[0] - a[0]) * k, 0, -(a[1] + (b[1] - a[1]) * k)); };
      out.lift = 0; out.busy = 0;
      if (now) { place(now, now.shown.value, out.at); out.busy = 1; return; }
      if (last && next) {
        const t = THREE.MathUtils.smoothstep(p, last.to, next.from);
        place(last, last.length, out.at); place(next, 0, spot);
        const gap = out.at.distanceTo(spot);
        out.at.lerp(spot, t); out.lift = Math.sin(t * Math.PI) * Math.min(0.5, 0.05 + gap * 0.22);
      } else if (next) place(next, 0, out.at);
      else if (last) place(last, last.length, out.at);
    },
    dispose: make.dispose,
  };
}

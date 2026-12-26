import * as THREE from "three";
import { FLAVOURS, type Flavour } from "@/lib/tickle/data";

/** A studio with long soft boxes, which is what makes metal look like metal. Only seen as reflections. */
export function createStudio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0.34, 0.33, 0.34);
  const panel = (w: number, h: number, x: number, y: number, z: number, light: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(light), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, y * 0.3, 0);
    room.add(m);
  };
  panel(3.2, 16, -9, 1, 5, 7);
  panel(1.1, 15, 10, 0, 4, 6);
  panel(5, 14, 7, 1, -8, 2.2);
  panel(12, 7, 0, 12, 2, 3.4);
  panel(16, 6, 0, -12, 3, 0.9);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const map = pmrem.fromScene(room, 0.012).texture;
  pmrem.dispose();
  return map;
}

/** The name, one letter at a time, each a little out of line as if somebody had tickled it. */
const JIGGLE = [[-0.05, 0.03], [0.07, -0.05], [-0.06, 0.04], [0.05, -0.04], [-0.07, 0.05], [0.06, -0.02]];
function wordmark(ctx: CanvasRenderingContext2D, size: number, font: string) {
  ctx.font = `400 ${size}px ${font}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const letters = [..."Tickle"];
  const widths = letters.map((l) => ctx.measureText(l).width * 0.98);
  let x = -widths.reduce((a, b) => a + b, 0) / 2;
  letters.forEach((l, i) => {
    ctx.save();
    ctx.translate(x + widths[i] / 2, size * JIGGLE[i][1]);
    ctx.rotate(JIGGLE[i][0]);
    ctx.fillText(l, -widths[i] / 2, 0);
    ctx.restore();
    x += widths[i];
  });
}

/** Draws the printed label. It is a flat drawing that wraps once around the can, with two fronts. */
export function drawLabel(f: Flavour, font: string, small: boolean) {
  const W = 3072, H = 2150, k = small ? 0.6 : 1;
  const c = document.createElement("canvas");
  c.width = W * k; c.height = H * k;
  const ctx = c.getContext("2d")!;
  ctx.scale(k, k);
  ctx.fillStyle = f.can;
  ctx.fillRect(0, 0, W, H);
  // Squiggles run all the way round, so their ends have to meet: the wave fits the width a whole number of times.
  const wave = (y: number, amp: number, times: number, phase: number) => {
    for (let x = 0; x <= W; x += 8) { const v = y + Math.sin((x / W) * Math.PI * 2 * times + phase) * amp; if (x) ctx.lineTo(x, v); else ctx.moveTo(x, v); }
  };
  ctx.fillStyle = f.second;
  ctx.beginPath(); wave(1700, 46, 8, 0); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  ctx.lineCap = "round";
  ctx.strokeStyle = f.print; ctx.lineWidth = 26;
  ctx.beginPath(); wave(1700, 46, 8, 0); ctx.stroke();
  ctx.beginPath(); wave(150, 30, 12, 1); ctx.stroke();

  for (const front of [W * 0.25, W * 0.75]) {
    ctx.save();
    ctx.translate(front + 175, 940);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = f.print;
    wordmark(ctx, 520, font);
    ctx.restore();
    ctx.fillStyle = f.print;
    ctx.font = `400 104px ${font}`;
    ctx.textAlign = "center";
    ctx.fillText(f.name, front, 1935);
  }
  // Fruit on both sides, between the fronts. The one on the seam is drawn at each edge, so its halves meet.
  const cy = 1010, r = 330;
  for (const cx of [0, W / 2, W]) {
    ctx.fillStyle = f.print; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    ctx.fillStyle = f.can; ctx.beginPath(); ctx.arc(cx, cy, r * 0.88, 0, 7); ctx.fill();
    ctx.fillStyle = ctx.strokeStyle = f.second;
    ctx.lineJoin = "round"; ctx.lineWidth = 22;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, w = Math.PI / 9 - 0.05;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34); ctx.arc(cx, cy, r * 0.78, a - w, a + w); ctx.closePath();
      ctx.stroke(); ctx.fill();
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = 16;
  return map;
}

/** Condensation. Every drop is a small dome, and the domes are stored as a normal map. */
function drops() {
  const N = 1024, data = new Uint8Array(N * N * 4);
  for (let i = 0; i < data.length; i += 4) { data[i] = data[i + 1] = 128; data[i + 2] = 255; data[i + 3] = 0; }
  let s = 11;
  const random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let n = 0; n < 1500; n++) {
    const r = 1.8 + Math.pow(random(), 5) * 15, x0 = random() * N, y0 = random() * N, tall = 1 + random() * 0.3;
    for (let y = Math.floor(-r * tall); y <= r * tall; y++) for (let x = Math.floor(-r); x <= r; x++) {
      const dx = x / r, dy = y / (r * tall), d = dx * dx + dy * dy;
      if (d > 1) continue;
      const i = ((((y0 + y) | 0) + N) % N * N + (((x0 + x) | 0) + N) % N) * 4, k = Math.sqrt(d);
      data[i] = 128 + dx * k * 118; data[i + 1] = 128 + dy * k * 118; data[i + 2] = 128 + 127 * Math.sqrt(Math.max(0, 1 - d * 0.86)); data[i + 3] = 255 * Math.min(1, (1 - k) * 4);
    }
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

const WALL: [number, number][] = [[0.735, -2.28], [0.80, -2.22], [0.885, -2.10], [0.935, -1.98], [0.95, -1.86], [0.95, 1.72], [0.935, 1.82], [0.89, 1.94], [0.83, 2.06], [0.79, 2.13]];
const TOP: [number, number][] = [[0.79, 2.13], [0.778, 2.17], [0.785, 2.20], [0.83, 2.225], [0.845, 2.255], [0.83, 2.285], [0.80, 2.29], [0.775, 2.27], [0.765, 2.19], [0.74, 2.15], [0.71, 2.155], [0.69, 2.185], [0.66, 2.19], [0, 2.19]];
const BASE: [number, number][] = [[0, -2.12], [0.4, -2.16], [0.60, -2.27], [0.655, -2.32], [0.70, -2.32], [0.735, -2.28]];
const round = (list: [number, number][], n: number) => new THREE.SplineCurve(list.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n);

export type Can = ReturnType<ReturnType<typeof createCans>["make"]>;

/** Makes cans that share their shape and their labels. Each can shows one flavour, or wipes from one to the next. */
export function createCans(font: string, small: boolean) {
  const labels = FLAVOURS.map((f) => drawLabel(f, font, small));
  const wet = drops();
  const steel = new THREE.MeshStandardMaterial({ color: 0xe6e7ea, metalness: 1, roughness: 0.2, transparent: true }); // Marked transparent so it is drawn in turn, after the backdrop.
  // The wall is straight in the middle, so it uses plain points there and soft corners at both ends.
  const wall = new THREE.LatheGeometry([...round(WALL.slice(0, 5), 16), ...round(WALL.slice(5), 16)], small ? 72 : 128);
  const at = wall.attributes.position, uv = wall.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setY(i, (at.getY(i) + 2.28) / 4.41);
  const top = new THREE.LatheGeometry(round(TOP, 60), 96);
  const base = new THREE.LatheGeometry(round(BASE, 24), 72);

  // The ring pull: a long loop with a finger hole, riveted to the lid.
  const loop = new THREE.Shape();
  loop.absellipse(0, 0, 0.21, 0.34, 0, Math.PI * 2);
  const hole = new THREE.Path();
  hole.absellipse(0, 0.11, 0.115, 0.145, 0, Math.PI * 2);
  loop.holes.push(hole);
  const pull = new THREE.ExtrudeGeometry(loop, { depth: 0.012, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.018, bevelSegments: 4, curveSegments: 36 }).rotateX(-Math.PI / 2).translate(0, 2.225, -0.17);
  const rivet = new THREE.CylinderGeometry(0.055, 0.065, 0.05, 24).translate(0, 2.24, 0.0);
  const mouth = new THREE.TorusGeometry(0.25, 0.012, 8, 48).scale(1, 1.18, 1).rotateX(-Math.PI / 2).translate(0, 2.192, 0.33);

  return {
    labels,
    make(index: number) {
      const u = { uA: { value: labels[index] }, uB: { value: labels[index] }, uWipe: { value: 0 }, uWet: { value: 1 } };
      const paint = new THREE.MeshPhysicalMaterial({ map: labels[index], metalness: 0.18, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.12, transparent: true, normalMap: wet, normalScale: new THREE.Vector2(0.9, 0.9) });
      wet.repeat.set(3, 2.2);
      paint.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, u);
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform sampler2D uA, uB; uniform float uWipe, uWet;")
          .replace("#include <map_fragment>", `
            float line = vMapUv.y + sin(vMapUv.x * 50.27) * 0.025;
            float next = smoothstep(-0.004, 0.004, uWipe * 1.1 - 0.05 - line);
            diffuseColor.rgb = mix(texture2D(uA, vMapUv).rgb, texture2D(uB, vMapUv).rgb, next);
            // A bright line of fresh soda runs along the edge of the wipe.
            diffuseColor.rgb += vec3(1.0) * smoothstep(0.012, 0.0, abs(uWipe * 1.1 - 0.05 - line)) * step(0.001, uWipe) * step(uWipe, 0.999);
            float drop = texture2D(normalMap, vNormalMapUv).a * uWet;
            diffuseColor.rgb *= 1.0 - drop * 0.12;`)
          .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(roughness, 0.06, drop);");
      };
      const group = new THREE.Group();
      const body = new THREE.Mesh(wall, paint);
      group.add(body, ...[top, base, pull, rivet, mouth].map((g) => new THREE.Mesh(g, steel)));
      return { group, u, paint };
    },
  };
}

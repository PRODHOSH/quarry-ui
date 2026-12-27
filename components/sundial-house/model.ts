import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const W = 8.4; // east to west
export const D = 5.2; // front to back
export const H = 1.16; // one floor
export const FLOORS = 5;
const T = 0.13; // wall thickness

const random = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
type Hole = [x: number, y: number, w: number, h: number];

/** A strip of card with windows cut out of it, standing from 0 to `len` along x. */
function wall(len: number, high: number, holes: Hole[], thick = T) {
  const s = new THREE.Shape();
  s.moveTo(0, 0).lineTo(len, 0).lineTo(len, high).lineTo(0, high).lineTo(0, 0);
  for (const [x, y, w, h] of holes) {
    const p = new THREE.Path();
    p.moveTo(x, y).lineTo(x, y + h).lineTo(x + w, y + h).lineTo(x + w, y).lineTo(x, y);
    s.holes.push(p);
  }
  return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number, turn = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (turn) g.rotateY(turn);
  return g.translate(x, y + h / 2, z).toNonIndexed();
};
const place = (g: THREE.BufferGeometry, x: number, z: number, turn = 0) => { const q = g.index ? g.toNonIndexed() : g; if (turn) q.rotateY(turn); return q.translate(x, 0, z); };
const merge = (list: THREE.BufferGeometry[]) => mergeGeometries(list.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute("uv"); return q; }))!;

/** Slight fibre in the card, so big white faces are not perfectly flat. */
function fibre() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const d = x.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { const v = 236 + Math.random() * 19; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The whole model: board, house in separate floors, trees and people. */
export function createModel(small: boolean) {
  const rand = random(4021);
  const root = new THREE.Group();
  const grain = fibre();
  // Card has no texture coordinates here, so the fibre is laid on in world space.
  const card = (color: THREE.ColorRepresentation, rough = 0.95) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough });
    m.onBeforeCompile = (s) => {
      s.uniforms.uGrain = { value: grain };
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCard;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCard = position;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCard; uniform sampler2D uGrain;")
        .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= texture2D(uGrain, vCard.xy * 0.45 + vCard.z * 0.37).rgb;");
    };
    return m;
  };
  const white = card(0xf3ede1);
  const shell = card(0xf7f2e8);
  const clay = card(0xc65a38);
  const oak = card(0xd3a871);
  const moss = card(0x8fa183);
  const solid = (g: THREE.BufferGeometry, m: THREE.Material, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };

  // The board it stands on, in stepped layers of card.
  const board = new THREE.Group();
  const step = (w: number, d: number, y: number, h: number, r: number, m: THREE.Material, x = 0, z = 0) => {
    const s = new THREE.Shape(), a = w / 2, b = d / 2;
    s.moveTo(-a + r, -b).lineTo(a - r, -b).absarc(a - r, -b + r, r, -Math.PI / 2, 0, false).lineTo(a, b - r).absarc(a - r, b - r, r, 0, Math.PI / 2, false).lineTo(-a + r, b).absarc(-a + r, b - r, r, Math.PI / 2, Math.PI, false).lineTo(-a, -b + r).absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5, false);
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 16 });
    g.rotateX(-Math.PI / 2);
    g.translate(x, y, z);
    board.add(solid(g, m));
  };
  step(16.6, 12.4, -0.62, 0.32, 0.5, oak);
  step(16.2, 12, -0.3, 0.14, 0.4, moss);
  step(12.6, 9.2, -0.16, 0.09, 1.3, white, -0.2, 0.2);
  step(9.9, 6.6, -0.07, 0.07, 0.2, shell);
  root.add(board);

  // Floors. Each one is its own group, so it can lift off.
  const glow: { m: THREE.MeshStandardMaterial; from: number }[] = [];
  const floors = Array.from({ length: FLOORS }, (_, f) => {
    const g = new THREE.Group();
    const top = f === FLOORS - 1;
    const back = top ? D - 1.1 : D; // the last floor steps back and leaves a terrace
    const z0 = -D / 2, z1 = z0 + back;
    const parts: THREE.BufferGeometry[] = [];
    const tall: Hole[] = [];
    const n = 7;
    for (let i = 0; i < n; i++) {
      const w = i % 3 === 1 ? 0.86 : 0.62;
      const cx = ((i + 0.5) * W) / n;
      tall.push(f === 0 && i === 3 ? [cx - 0.42, 0.001, 0.84, 0.92] : [cx - w / 2, i % 3 === 1 ? 0.08 : 0.3, w, i % 3 === 1 ? 0.86 : 0.64]);
    }
    parts.push(place(wall(W, H - 0.08, tall), -W / 2, z1 - T));
    parts.push(place(wall(W, H - 0.08, tall.filter((_, i) => i % 2 === 0).map(([x, y, w, h]) => [x, y, w * 0.8, h])), -W / 2, z0));
    const sideHoles: Hole[] = [[0.6, 0.3, 0.7, 0.62], [2.0, 0.08, 1.0, 0.86], [back - 1.4, 0.3, 0.7, 0.62]];
    parts.push(place(wall(back - 2 * T, H - 0.08, sideHoles), W / 2 - T, z1 - T, Math.PI / 2), place(wall(back - 2 * T, H - 0.08, sideHoles), -W / 2, z1 - T, Math.PI / 2));
    // Window frames: thin card strips across the middle of each opening.
    for (const [x, y, w, h] of tall) parts.push(box(0.022, h, 0.03, -W / 2 + x + w / 2, y, z1 - T / 2));
    const deck = box(W + 0.12, 0.08, back + 0.12, 0, -0.08, (z0 + z1) / 2);
    g.add(solid(merge(parts), shell), solid(merge([deck]), white));

    // Balconies on the front, not on every floor in the same place.
    const rails: THREE.BufferGeometry[] = [];
    if (f > 0 && !top) for (const i of f % 2 ? [1, 4] : [1, 4, 6].slice(f === 2 ? 1 : 0)) {
      const cx = -W / 2 + ((i + 0.5) * W) / n, w = 1.36, d = 0.62;
      rails.push(box(w, 0.055, d, cx, -0.055, z1 + d / 2));
      for (let k = 0; k <= 11; k++) rails.push(box(0.016, 0.38, 0.016, cx - w / 2 + 0.02 + (k * (w - 0.04)) / 11, 0, z1 + d - 0.02));
      for (const s of [-1, 1]) for (let k = 1; k < 5; k++) rails.push(box(0.016, 0.38, 0.016, cx + s * (w / 2 - 0.02), 0, z1 + (k * d) / 5));
      rails.push(box(w, 0.025, 0.03, cx, 0.38, z1 + d - 0.02));
    }
    if (rails.length) g.add(solid(merge(rails), white));
    // Terracotta blinds on a few windows.
    const blinds: THREE.BufferGeometry[] = [];
    tall.forEach(([x, y, w, h], i) => { if (f && rand() > 0.62 && i % 3 !== 1) blinds.push(box(w + 0.05, 0.03, 0.3, -W / 2 + x + w / 2, y + h, z1 + 0.15)); });
    if (blinds.length) g.add(solid(merge(blinds), clay));

    // Glass that lights up in the evening, each window at its own minute.
    tall.forEach(([x, y, w, h]) => {
      const m = new THREE.MeshStandardMaterial({ color: 0x9fb0ae, roughness: 0.2, transparent: true, opacity: f === 2 ? 0.12 : 0.62, emissive: 0xffb258, emissiveIntensity: 0, depthWrite: false });
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      pane.position.set(-W / 2 + x + w / 2, y + h / 2, z1 - T * 0.7);
      g.add(pane);
      if (rand() > 0.24) glow.push({ m, from: 18.9 + rand() * 1.8 });
    });
    for (const s of [-1, 1]) sideHoles.forEach(([x, y, w, h]) => {
      const m = new THREE.MeshStandardMaterial({ color: 0x9fb0ae, roughness: 0.2, transparent: true, opacity: f === 2 ? 0.12 : 0.62, emissive: 0xffb258, emissiveIntensity: 0, depthWrite: false, side: THREE.DoubleSide });
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      pane.rotation.y = Math.PI / 2;
      pane.position.set(s * (W / 2 - T * 0.6), y + h / 2, z1 - T - x - w / 2);
      g.add(pane);
      if (rand() > 0.3) glow.push({ m, from: 18.9 + rand() * 1.8 });
    });

    // The third floor opens, so it has rooms and small card furniture.
    if (f === 2) {
      const inner = merge([
        place(wall(back - 2 * T, H - 0.1, [[1.7, 0.001, 0.55, 0.86]], 0.07), -1.55, z1 - T, Math.PI / 2),
        place(wall(back - 2 * T, H - 0.1, [[2.6, 0.001, 0.55, 0.86]], 0.07), 1.75, z1 - T, Math.PI / 2),
        place(wall(3.2, H - 0.1, [[0.3, 0.001, 0.55, 0.86], [2.2, 0.001, 0.55, 0.86]], 0.07), -1.5, -0.55),
        place(wall(2.4, H - 0.1, [[1.5, 0.001, 0.55, 0.86]], 0.07), 1.8, -0.35),
        place(wall(2.55, H - 0.1, [[0.6, 0.001, 0.55, 0.86]], 0.07), -W / 2 + T, -0.1),
      ]);
      const things = merge([
        box(1.3, 0.22, 0.56, -0.5, 0, 0.25), box(1.3, 0.26, 0.14, -0.5, 0.2, 0.03), box(0.56, 0.2, 0.9, 0.55, 0, 1.0), box(0.5, 0.14, 0.4, -0.45, 0, 1.0),
        box(1.0, 0.26, 1.3, 3.0, 0, 1.2), box(1.0, 0.3, 0.1, 3.0, 0, 0.5), box(1.0, 0.26, 1.2, -3.1, 0, 1.35), box(1.0, 0.3, 0.1, -3.1, 0, 0.72),
        box(0.3, 0.42, 1.6, -3.85, 0, -1.4), box(1.6, 0.42, 0.34, 0.1, 0, -2.2), box(0.9, 0.42, 0.34, 3.1, 0, -2.2), box(0.34, 0.7, 0.34, 1.35, 0, -2.2),
      ]);
      const wood = merge([
        box(W - 2 * T, 0.012, back - 2 * T, 0, 0, (z0 + z1) / 2), box(1.5, 0.045, 0.62, 0.35, 0.3, -1.25), ...[-0.65, 0.65].map((o) => box(0.05, 0.3, 0.5, 0.35 + o, 0, -1.25)),
        ...[-0.45, 0, 0.45].flatMap((o) => [box(0.2, 0.2, 0.2, 0.35 + o, 0, -0.82), box(0.2, 0.2, 0.2, 0.35 + o, 0, -1.68)]),
      ]);
      const rug = merge([box(1.7, 0.02, 1.2, -0.35, 0.012, 0.95), box(0.36, 0.05, 0.24, -0.9, 0.22, 0.3), box(1.0, 0.05, 0.5, 3.0, 0.26, 1.55), box(1.0, 0.05, 0.5, -3.1, 0.26, 1.7)]);
      g.add(solid(inner, shell), solid(things, white), solid(wood, oak), solid(rug, clay));
    } else g.add(new THREE.Mesh(new THREE.BoxGeometry(W - 0.5, H - 0.2, back - 0.5).translate(0, H / 2 - 0.02, (z0 + z1) / 2), new THREE.MeshStandardMaterial({ color: 0x5c5a50, roughness: 1 })));
    if (top) {
      const roof = [box(W + 0.12, 0.08, back + 0.12, 0, H - 0.08, (z0 + z1) / 2)];
      for (const [w, d, x, z] of [[W + 0.12, 0.1, 0, z0 - 0.01], [W + 0.12, 0.1, 0, z1 + 0.01], [0.1, back, W / 2 + 0.01, (z0 + z1) / 2], [0.1, back, -W / 2 - 0.01, (z0 + z1) / 2]]) roof.push(box(w, 0.2, d, x, H, z));
      roof.push(box(1.5, 0.75, 1.3, 2.3, H, -1.1), box(1.7, 0.06, 1.5, 2.3, H + 0.75, -1.1));
      g.add(solid(merge(roof), shell));
      g.add(solid(merge([box(2.2, 0.16, 0.42, -2.2, H, 0.6), box(2.2, 0.16, 0.42, -2.2, H, -1.6), box(0.42, 0.16, 1.7, -3.6, H, -0.5)]), oak));
    }
    root.add(g);
    return g;
  });
  const door = solid(merge([box(1.5, 0.05, 0.6, 0, 0.96, D / 2 + 0.28)]), clay);
  floors[0].add(door);

  // Trees: wooden pins with balls of moss, like the ones model makers use.
  const balls = new THREE.IcosahedronGeometry(1, small ? 2 : 3);
  const trunk = new THREE.CylinderGeometry(0.035, 0.05, 1, 7).translate(0, 0.5, 0);
  const spots: [number, number, number][] = [];
  let guard = 0;
  while (spots.length < 24 && guard++ < 900) {
    const x = (rand() - 0.5) * 15.4, z = (rand() - 0.5) * 11.2;
    if (Math.abs(x) < W / 2 + 1 && Math.abs(z) < D / 2 + 1.1) continue;
    if (z > 1.5 && Math.abs(x) < 2.6) continue;
    if (spots.some(([a, b]) => Math.hypot(a - x, b - z) < 1.25)) continue;
    spots.push([x, z, 0.75 + rand() * 0.7]);
  }
  for (const [x, z] of [[-1.4, 0.6], [-2.2, 0.6], [-3.0, 0.6], [-1.6, -1.6], [-2.8, -1.6], [-3.6, -0.6]]) spots.push([x, z, -0.32 - rand() * 0.12]);
  const crowns = new THREE.InstancedMesh(balls, card(0x9fb08c), spots.length);
  const sticks = new THREE.InstancedMesh(trunk, oak, spots.length);
  const o = new THREE.Object3D();
  const tint = new THREE.Color();
  spots.forEach(([x, z, s], i) => {
    const roof = s < 0, k = Math.abs(s), y = roof ? 0.13 : -0.16;
    o.position.set(x, y, z); o.rotation.set(0, rand() * 6, (rand() - 0.5) * 0.08); o.scale.set(roof ? 0.5 : 1, k * (roof ? 0.6 : 0.95), roof ? 0.5 : 1); o.updateMatrix(); sticks.setMatrixAt(i, o.matrix);
    o.position.y = y + k * (roof ? 0.8 : 1.32); o.scale.set(k * 0.56, k * 0.6, k * 0.56); o.updateMatrix(); crowns.setMatrixAt(i, o.matrix);
    crowns.setColorAt(i, tint.setHSL(0.24 + rand() * 0.05, 0.16 + rand() * 0.14, 0.62 + rand() * 0.2));
  });
  crowns.castShadow = crowns.receiveShadow = sticks.castShadow = true;
  // The ones on the roof ride with the top floor, so they live in its own group.
  const garden = new THREE.Group();
  const ground = 24;
  const split = (m: THREE.InstancedMesh, from: number, to: number) => {
    const c = new THREE.InstancedMesh(m.geometry, m.material, to - from), t = new THREE.Matrix4(), q = new THREE.Color();
    for (let i = from; i < to; i++) { m.getMatrixAt(i, t); c.setMatrixAt(i - from, t); if (m.instanceColor) { m.getColorAt(i, q); c.setColorAt(i - from, q); } }
    c.castShadow = c.receiveShadow = true;
    return c;
  };
  const cut = Math.min(ground, spots.length - 6);
  root.add(split(crowns, 0, cut), split(sticks, 0, cut));
  garden.add(split(crowns, cut, spots.length), split(sticks, cut, spots.length));
  garden.position.y = H;
  floors[FLOORS - 1].add(garden);

  // People, cut from card.
  const person = new THREE.Shape();
  person.moveTo(-0.07, 0).lineTo(-0.05, 0.3).quadraticCurveTo(-0.11, 0.4, -0.07, 0.5).quadraticCurveTo(-0.03, 0.55, -0.025, 0.56).absarc(0, 0.62, 0.052, Math.PI * 1.3, -Math.PI * 0.3, true).quadraticCurveTo(0.09, 0.53, 0.09, 0.4).lineTo(0.05, 0.28).lineTo(0.08, 0).lineTo(0.02, 0).lineTo(0, 0.24).lineTo(-0.02, 0).lineTo(-0.07, 0);
  const cutout = new THREE.ExtrudeGeometry(person, { depth: 0.02, bevelEnabled: false });
  const people = [[-0.6, 3.9, 0.2], [0.35, 4.3, -0.5], [0.62, 4.25, -0.5], [3.4, 3.7, 0.9], [-3.6, 3.8, 1.4], [5.4, 1.2, 0.3], [-5.3, -0.8, 1.1]].map(([x, z, r]) => { const g = cutout.clone(); g.rotateY(r); return g.translate(x, -0.07, z); });
  root.add(solid(merge(people), clay));

  return {
    root, floors, glow,
    /** Lifts everything above the open floor, one after the other. */
    open(t: number) {
      floors.forEach((g, i) => {
        const up = i < 3 ? 0 : THREE.MathUtils.clamp(t * 1.35 - (FLOORS - 1 - i) * 0.35, 0, 1);
        const s = up * up * (3 - 2 * up);
        g.position.set(0, i * H + s * (3.6 + (i - 3) * 0.9), 0);
      });
    },
  };
}

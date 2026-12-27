import * as THREE from "three";
import { clamp, lerp, smooth } from "@/lib/cinema/reel";
import { boxUV, createSurfaces } from "@/lib/cinema/surfaces";
import type { Place } from "@/lib/foldaway/data";

/** Half the open book: every page is W wide and D deep. */
export const W = 4, D = 5.2;

const PAPER = { size: 1024, bump: 0.42, code: `
  float high(vec2 u) { return .5 + (fbm(u * 22., 22., 5) - .5) * .5 + (noise(vec2(u.x * 60., u.y * 240.), 60.) - .5) * .1 + (noise(u * 300., 300.) - .5) * .16; }
  vec3 tint(vec2 u, float h) { return vec3(.93 + (fbm(u * 40., 40., 3) - .5) * .12); }
  float rough(vec2 u, float h) { return .9; }` };

const rnd = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s); };
type Top = (x: number) => number;
const waves = (n: number, high: number): Top => (x) => high + 0.13 * (1 - Math.abs(Math.sin(x * 2.1 + n * 1.3))) * 1.5 + 0.05 * Math.sin(x * 1.1 + n);
const hills = (n: number, high: number, size = 0.3): Top => (x) => high + size * (Math.sin(x * 0.8 + n * 2.1) * 0.6 + Math.sin(x * 1.7 + n) * 0.3 + Math.sin(x * 4.3 + n * 5) * 0.06);

type Strip = { z: number; color: number; top: Top; drift?: number };
type Card = { cell: number; x: number; z: number; size: number; y?: number; arm?: boolean; move?: "sail" | "leap" | "cable" | "float" | "walk" | "turn"; flip?: boolean; delay?: number };
type Spread = { place: Place; page: string; strips: Strip[]; cards: Card[] };

/** What stands on each spread. Cells count from the top left of the picture sheet, three across. */
const SPREADS: Spread[] = [
  { place: "island", page: "#3c97a3", strips: [
    { z: -1.75, color: 0xe9d3a0, top: hills(1, 0.42, 0.22) }, { z: -1.1, color: 0x6e9a58, top: hills(4, 0.24, 0.16) }, { z: -0.35, color: 0x9ed3cf, top: waves(1, 0.12), drift: 0.12 }, { z: 0.3, color: 0x57aeb4, top: waves(2, 0.14), drift: -0.16 }, { z: 0.95, color: 0x2a8794, top: waves(3, 0.12), drift: 0.2 }, { z: 1.6, color: 0x176a7a, top: waves(4, 0.1), drift: -0.14 }, { z: 2.2, color: 0x0f5262, top: waves(5, 0.04), drift: 0.1 }],
    cards: [{ cell: 5, x: -1.1, z: -2.2, size: 1.5, y: 1.95, arm: true, move: "turn", delay: 0.2 }, { cell: 0, x: -2.65, z: -1.4, size: 2.7 }, { cell: 2, x: 2.05, z: -1.45, size: 2.9, delay: 0.08 }, { cell: 3, x: 0.55, z: -0.75, size: 1.75, delay: 0.14 }, { cell: 1, x: -1.35, z: 0.1, size: 1.6, y: 0.14, move: "sail", delay: 0.1 }, { cell: 4, x: 2.2, z: 1.25, size: 1.35, y: 0.02, move: "leap", delay: 0.2 }] },
  { place: "mountain", page: "#dfe9ee", strips: [
    { z: -2.0, color: 0xa9c0d2, top: hills(2, 0.7, 0.4) }, { z: -0.95, color: 0xc7d8e2, top: hills(6, 0.4, 0.26) }, { z: 0.1, color: 0xe3ecf0, top: hills(3, 0.28, 0.2) }, { z: 1.2, color: 0xf4f6f4, top: hills(8, 0.2, 0.18) }, { z: 2.1, color: 0xffffff, top: hills(5, 0.1, 0.12) }],
    cards: [{ cell: 0, x: 1.95, z: -2.25, size: 3.6 }, { cell: 0, x: -1.75, z: -2.3, size: 3.1, flip: true, delay: 0.06 }, { cell: 5, x: -2.7, z: -1.6, size: 1.5, y: 1.9, arm: true, move: "float", delay: 0.2 }, { cell: 2, x: 0, z: -1.3, size: 1.35, y: 1.5, move: "cable", delay: 0.22 }, { cell: 3, x: 2.75, z: -0.55, size: 1.9, delay: 0.1 }, { cell: 1, x: -2.0, z: -0.45, size: 2.3, y: 0.05, delay: 0.12 }, { cell: 4, x: 1.35, z: 0.75, size: 1.65, delay: 0.16 }, { cell: 3, x: -3.15, z: 0.75, size: 1.25, flip: true, delay: 0.2 }] },
  { place: "desert", page: "#d98f4c", strips: [
    { z: -2.0, color: 0xc56b3a, top: hills(7, 0.6, 0.34) }, { z: -0.9, color: 0xd98546, top: hills(3, 0.34, 0.26) }, { z: 0.25, color: 0xe7a35c, top: hills(9, 0.22, 0.2) }, { z: 1.3, color: 0xf0bb74, top: hills(4, 0.16, 0.18) }, { z: 2.15, color: 0xf7d190, top: hills(6, 0.06, 0.12) }],
    cards: [{ cell: 5, x: -2.9, z: -2.3, size: 1.35, y: 2.25, arm: true, move: "float", delay: 0.2 }, { cell: 0, x: -1.75, z: -1.45, size: 3.1 }, { cell: 2, x: 2.9, z: -2.1, size: 1.7, y: 1.7, arm: true, move: "float", delay: 0.24 }, { cell: 3, x: 0.75, z: -1.2, size: 2.1, delay: 0.08 }, { cell: 4, x: 2.35, z: -0.35, size: 2.25, y: 0.06, delay: 0.12 }, { cell: 1, x: -1.7, z: 0.8, size: 1.75, y: 0.02, move: "walk", delay: 0.16 }, { cell: 3, x: -3.3, z: 0.3, size: 1.4, flip: true, delay: 0.2 }] },
];

/** The printed ground of a spread, as if several sheets of coloured paper were glued on top of each other. */
function print(s: Spread) {
  const c = document.createElement("canvas");
  c.width = 1664; c.height = 1080;
  const g = c.getContext("2d")!;
  g.fillStyle = s.page; g.fillRect(0, 0, c.width, c.height);
  g.shadowColor = "rgba(20,20,40,.35)"; g.shadowBlur = 16; g.shadowOffsetY = 7;
  const tones = s.strips.map((x) => `#${new THREE.Color(x.color).getHexString()}`);
  tones.forEach((tone, i) => {
    g.fillStyle = tone; g.beginPath();
    const y0 = ((s.strips[i].z + D / 2) / D) * c.height;
    for (let x = -20; x <= c.width + 20; x += 8) g.lineTo(x, y0 - 14 + Math.sin(x * 0.006 + i * 2) * 26 + Math.sin(x * 0.017 + i) * 9);
    g.lineTo(c.width + 20, c.height + 20); g.lineTo(-20, c.height + 20); g.fill();
  });
  // The way there, stitched in white thread.
  g.shadowBlur = 3; g.shadowOffsetY = 2; g.strokeStyle = "#fffaf0"; g.lineWidth = 7; g.setLineDash([22, 17]); g.lineCap = "round";
  g.beginPath(); g.moveTo(120, 960); g.bezierCurveTo(520, 760, 620, 1060, 940, 900); g.bezierCurveTo(1200, 770, 1300, 960, 1540, 800); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

type Item = { hold: THREE.Group; fold: THREE.Group; body: THREE.Object3D; x: number; z: number; y: number; back: boolean; lift: number; delay: number; card?: Card; strip?: Strip; arm?: THREE.Mesh };

export function createBook(renderer: THREE.WebGLRenderer, small: boolean, sheets: Record<Place, THREE.Texture>) {
  const root = new THREE.Group();
  const surfaces = createSurfaces(renderer, small);
  const paper = surfaces.make(PAPER);
  const sheet = (color: THREE.ColorRepresentation) => new THREE.MeshStandardMaterial({ ...paper, map: null, color, roughness: 1, metalness: 0, side: THREE.DoubleSide });
  const cast = <T extends THREE.Mesh>(m: T) => { m.castShadow = m.receiveShadow = true; return m; };

  // Cover, page blocks and the linen spine.
  const linen = sheet(0xd2492a), white = sheet(0xf6ecd6);
  const edge = document.createElement("canvas"); edge.width = 8; edge.height = 64;
  const eg = edge.getContext("2d")!; for (let i = 0; i < 64; i++) { eg.fillStyle = i % 4 ? "#f3e7cd" : "#cdbb98"; eg.fillRect(0, i, 8, 1); }
  const lines = new THREE.CanvasTexture(edge); lines.colorSpace = THREE.SRGBColorSpace;
  const cut = new THREE.MeshStandardMaterial({ map: lines, roughness: 0.95 });
  for (const s of [-1, 1]) {
    const board = cast(new THREE.Mesh(boxUV(new THREE.BoxGeometry(W + 0.2, 0.07, D + 0.32), 1.6), linen)); board.position.set(s * (W / 2 + 0.12), -0.3, 0);
    root.add(board);
  }
  const blocks = [-1, 1].map((s) => { const b = cast(new THREE.Mesh(new THREE.BoxGeometry(W, 1, D), [cut, cut, white, white, cut, cut])); b.position.x = (s * W) / 2; root.add(b); return b; });
  const spine = cast(new THREE.Mesh(boxUV(new THREE.BoxGeometry(0.5, 0.07, D + 0.32), 1.6), linen)); spine.position.y = -0.31; root.add(spine);

  // Pages. The two at the ends lie still, the two in the middle bend and turn.
  const N = 40, prints = SPREADS.map(print);
  const page = (spread: number, right: boolean) => {
    const g = new THREE.PlaneGeometry(W, D, N, 1).rotateX(-Math.PI / 2);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setX(i, right ? 0.5 + uv.getX(i) * 0.5 : uv.getX(i) * 0.5);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: prints[spread], normalMap: paper.normalMap, roughness: 0.95, side: THREE.DoubleSide }));
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    root.add(m);
    return m;
  };
  const left0 = page(0, false), right2 = page(2, true);
  left0.position.x = -W / 2; right2.position.x = W / 2;
  const leaves = [0, 1].map((i) => ({ front: page(i, true), back: page(i + 1, false), t: 0, path: Array.from({ length: N + 1 }, () => ({ x: 0, y: 0, a: 0 })) }));

  const bend = (leaf: (typeof leaves)[number], t: number, base: number, end: number) => {
    leaf.t = t;
    const turn = t * Math.PI, curl = Math.sin(turn) * 0.75, h = W / N;
    let x = 0, y = lerp(base, end, t);
    for (let i = 0; i <= N; i++) {
      const s = i / N, a = clamp(turn - curl * (s - 0.35) + Math.sin(turn) * (1 - s) * 0.25, 0, Math.PI);
      leaf.path[i] = { x, y, a };
      x += Math.cos(a) * h; y += Math.sin(a) * h;
    }
    for (const [mesh, off, back] of [[leaf.front, 0.012, false], [leaf.back, -0.012, true]] as const) {
      const p = mesh.geometry.attributes.position as THREE.BufferAttribute, n = mesh.geometry.attributes.normal as THREE.BufferAttribute;
      for (let row = 0; row < 2; row++) for (let i = 0; i <= N; i++) {
        const q = leaf.path[back ? N - i : i], k = row * (N + 1) + i, nx = -Math.sin(q.a), ny = Math.cos(q.a);
        p.setXY(k, q.x + nx * off, q.y + ny * off); n.setXYZ(k, back ? -nx : nx, back ? -ny : ny, 0);
      }
      p.needsUpdate = n.needsUpdate = true;
    }
  };

  // Everything that stands up. A piece is glued to one page and folds along its own foot.
  const spreads = SPREADS.map((s, n) => {
    const items: Item[] = [];
    const add = (body: THREE.Object3D, o: Omit<Item, "hold" | "fold" | "body" | "back" | "lift">) => {
      const hold = new THREE.Group(), fold = new THREE.Group();
      fold.add(body); hold.add(fold); root.add(hold);
      items.push({ ...o, hold, fold, body, back: o.z < 0, lift: 0.016 + items.length * 0.005 });
      return items[items.length - 1];
    };
    s.strips.forEach((strip, i) => {
      const mat = sheet(strip.color);
      for (const side of [-1, 1]) {
        const shape = new THREE.Shape(), wide = strip.drift ? W - 0.25 : W - 0.08;
        const x0 = side < 0 ? -wide : 0, x1 = side < 0 ? 0 : wide;
        shape.moveTo(x0, -0.02);
        for (let k = 0; k <= 60; k++) { const x = lerp(x0, x1, k / 60); shape.lineTo(x, Math.max(0.03, strip.top(x)) + (rnd(k + i * 9) - 0.5) * 0.006); }
        shape.lineTo(x1, -0.02);
        const g = boxUV(new THREE.ExtrudeGeometry(shape, { depth: 0.022, bevelEnabled: false }), 1.7);
        const m = cast(new THREE.Mesh(g, mat));
        m.position.x = (-side * W) / 2;
        add(m, { x: (side * W) / 2, z: strip.z, y: 0, delay: i * 0.025, strip });
      }
    });
    const map = sheets[s.place];
    s.cards.forEach((card) => {
      const g = new THREE.PlaneGeometry(card.size, card.size).translate(0, card.size * (0.5 - 14 / 512), 0), uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, ((card.cell % 3) + (card.flip ? 1 - uv.getX(i) : uv.getX(i))) / 3, (1 - Math.floor(card.cell / 3) + uv.getY(i)) / 2);
      const face = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, alphaToCoverage: true, roughness: 0.92, normalMap: paper.normalMap, normalScale: new THREE.Vector2(0.35, 0.35) });
      const rim = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 1, side: THREE.DoubleSide });
      rim.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb = vec3(.86, .8, .68);"); };
      const body = new THREE.Group(), front = new THREE.Mesh(g, face);
      front.receiveShadow = true; front.position.z = 0.03;
      body.add(front);
      for (const z of [0.018, 0.006]) { const b = new THREE.Mesh(g, rim); b.position.z = z; b.castShadow = z < 0.01; b.receiveShadow = true; body.add(b); }
      const y = card.y ?? 0, item = add(body, { x: card.x, z: card.z, y, delay: card.delay ?? 0, card });
      if (card.arm) { const arm = cast(new THREE.Mesh(new THREE.BoxGeometry(0.07, y + card.size * 0.4, 0.012), white)); arm.position.set(0, (y + card.size * 0.4) / 2, -0.01); item.fold.add(arm); item.arm = arm; }
    });
    return { items, k: 0 };
  });
  // The rope of the cable car, from ridge to ridge.
  const SLOPE = 0.247, rope = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 7.6, 8).rotateZ(Math.PI / 2 + Math.atan(SLOPE)), new THREE.MeshStandardMaterial({ color: 0x3b3a40, roughness: 0.7 }));
  rope.castShadow = true; root.add(rope);

  const at = { x: 0, y: 0, a: 0 };
  const along = (leaf: (typeof leaves)[number], s: number) => { const f = clamp(s / W) * N, i = Math.min(N - 1, Math.floor(f)), u = f - i, a = leaf.path[i], b = leaf.path[i + 1]; at.x = lerp(a.x, b.x, u); at.y = lerp(a.y, b.y, u); at.a = lerp(a.a, b.a, u); return at; };

  return {
    root,
    /** Where the lamp of the market stall is, for a light that belongs to it. */
    lamp: new THREE.Vector3(2.35, 0.95, 0.25),
    update(turns: [number, number], time: number, still: boolean) {
      const read = (turns[0] + turns[1]) / 2, hl = 0.1 + read * 0.14, hr = 0.24 - read * 0.14;
      [hl, hr].forEach((h, i) => { blocks[i].scale.y = h; blocks[i].position.y = -0.265 + h / 2; });
      const yl = -0.265 + hl, yr = -0.265 + hr;
      left0.position.y = yl + 0.004; right2.position.y = yr + 0.004;
      leaves.forEach((l, i) => { bend(l, turns[i], yr + 0.012 + (1 - i) * 0.012, yl + 0.012 + i * 0.012); });
      spreads.forEach((s, n) => {
        const before = n === 0 ? 1 : turns[n - 1], after = n === 2 ? 0 : turns[n];
        const on = before > 0.02 && after < 0.98;
        s.k = Math.min(smooth(0.5, 1, before), 1 - smooth(0.0, 0.42, after));
        for (const it of s.items) {
          it.hold.visible = on;
          if (!on) continue;
          const right = it.x > 0;
          // Opening is quick with a small bounce, closing is flat and calm.
          const raw = after > 0 ? 1 - smooth(it.delay * 0.5, 0.42, after) : clamp((before - 0.5 - it.delay * 0.7) / 0.34);
          const up = after > 0 ? raw : raw >= 1 ? 1 : 1 - Math.pow(1 - raw, 3) * Math.cos(raw * 7.5);
          if (right) { if (n === 2) { it.hold.position.set(it.x, yr + 0.004, it.z); it.hold.rotation.z = 0; } else { const q = along(leaves[n], it.x); it.hold.position.set(q.x, q.y + 0.012, it.z); it.hold.rotation.z = q.a; } }
          else if (n === 0) { it.hold.position.set(it.x, yl + 0.004, it.z); it.hold.rotation.z = 0; }
          else { const q = along(leaves[n - 1], -it.x); it.hold.position.set(q.x, q.y, it.z); it.hold.rotation.z = q.a - Math.PI; }
          it.fold.rotation.x = (1 - up) * (it.back ? 1 : -1) * (Math.PI / 2 - 0.004);
          it.fold.position.y = it.lift * (1 - up);
          const t = still ? 0 : time, c = it.card;
          if (it.strip?.drift) it.body.position.x = (it.x < 0 ? W / 2 : -W / 2) + Math.sin(t * 0.7 + it.z * 2) * it.strip.drift * 0.6;
          if (!c) continue;
          let x = 0, y = it.y, r = 0;
          if (c.move === "sail") { x = Math.sin(t * 0.32) * 0.75; y += Math.sin(t * 1.4) * 0.035; r = Math.sin(t * 1.1) * 0.05; }
          if (c.move === "leap") { const q = (t * 0.32 + 0.35) % 1; y += Math.sin(q * Math.PI) * 0.42 - 0.3; x = (q - 0.5) * -0.5; r = (0.5 - q) * -0.7; }
          if (c.move === "float") y += Math.sin(t * 0.9 + c.x) * 0.05 * (c.arm ? 0.4 : 1);
          if (c.move === "walk") { x = Math.sin(t * 0.16) * 0.7; y += Math.abs(Math.sin(t * 2.2)) * 0.03; r = Math.sin(t * 2.2) * 0.02; }
          if (c.move === "cable") { x = Math.sin(t * 0.2 - 0.4) * 1.35; y += x * SLOPE; }
          it.body.position.set(x, y, 0);
          it.body.rotation.z = c.move === "turn" ? t * 0.06 : r;
          if (c.move === "turn") { const h = c.size * (0.5 - 14 / 512); it.body.position.set(Math.sin(t * 0.06) * h, y + h - Math.cos(t * 0.06) * h, 0); }
          if (c.move === "cable") { rope.visible = up > 0.9; rope.position.set(it.hold.position.x, it.hold.position.y + it.y + c.size * 0.83, it.hold.position.z - 0.012); }
        }
      });
      if (!spreads[1].items[0].hold.visible) rope.visible = false;
    },
    dispose() { surfaces.dispose(); prints.forEach((p) => p.dispose()); lines.dispose(); },
  };
}

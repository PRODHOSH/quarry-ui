import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createGrass, createTrees, type TreeSpot } from "@/lib/cinema/foliage";
import { clamp } from "@/lib/cinema/reel";
import { boxUV, createSurfaces, RECIPES, solid } from "@/lib/cinema/surfaces";

/** Half the length and half the width of the tent, the height of its edge and of its two tops. */
const A = 5.6, B = 3.3, EDGE = 2.2, TOP = 4.7, PEAKS = [-2.5, 2.5];
export const PALETTE = [0xff8a1f, 0xffb02e, 0xe2316b, 0xb3154a, 0xff5f8f];
const rnd = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** Height of the sailcloth: steep at the poles, saddle between them, scooped along the edge. */
function sail(x: number, z: number) {
  const inside = Math.max(0, 1 - Math.pow(Math.abs(x) / A, 3)) * Math.max(0, 1 - Math.pow(Math.abs(z) / B, 2.4));
  const peak = PEAKS.reduce((s, p) => s + Math.pow(1 / (1 + Math.hypot((x - p) * 0.95, z) * 1.02), 3.2), 0) ** (1 / 1.7);
  const rim = Math.max(Math.pow(Math.abs(x) / A, 8), Math.pow(Math.abs(z) / B, 8)), along = Math.abs(z) / B > Math.abs(x) / A ? Math.sin(((x + A) / 2.8) * Math.PI) : Math.sin(((z + B) / 3.3) * Math.PI);
  return EDGE + (TOP - EDGE) * Math.min(1, peak * 0.92 + inside * 0.13) * Math.pow(inside, 0.55) - rim * along * along * 0.2;
}

export function createParty(renderer: THREE.WebGLRenderer, small: boolean) {
  const root = new THREE.Group(), time = { value: 0 }, surfaces = createSurfaces(renderer, small);
  const wood = solid(surfaces.make(RECIPES.planks), { color: 0x9a6a3e }), soil = surfaces.make(RECIPES.soil), white = new THREE.MeshPhysicalMaterial({ color: 0xf4efe6, roughness: 0.25, clearcoat: 0.6 });
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, to: THREE.Object3D = root) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };

  const ground = mesh(boxUV(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), 3), solid(soil, { color: 0x98a052 })); ground.castShadow = false;
  root.add(createGrass(small ? 14000 : 52000, [34, 25], () => true, { time, y: 0, height: 0.15, color: 0xa3ac52 }));
  const trees: TreeSpot[] = [];
  for (let i = 0; i < 17; i++) { const a = Math.PI * (1.02 + (i / 16) * 0.96), r = 13.5 + rnd(i) * 6; trees.push({ x: Math.cos(a) * r * 1.25, z: Math.sin(a) * r * 0.82 + 1, size: 4.4 + rnd(i + 30) * 2.8 }); }
  trees.push({ x: -13.5, z: 5.5, size: 5.6 }, { x: 14.5, z: 6.5, size: 6 });
  root.add(createTrees(trees, { cards: small ? 380 : 900, seed: 5, time, color: 0x7c8f3f }));

  /* The tent. One sheet of cloth that starts flat on the grass. */
  const raise = { value: 0 }, glow = { value: 0 }, sheet = new THREE.PlaneGeometry(A * 2, B * 2, small ? 84 : 140, small ? 50 : 84).rotateX(-Math.PI / 2), sp = sheet.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sp.count; i++) sp.setY(i, sail(sp.getX(i), sp.getZ(i)));
  sheet.computeVertexNormals();
  const cloth = new THREE.MeshPhysicalMaterial({ color: 0xf7ecd6, roughness: 0.85, side: THREE.DoubleSide, sheen: 0.3, sheenColor: new THREE.Color(0xfff0d8) });
  const lift = `float up = smoothstep(0., 1., uRaise); float tall = position.y; float loose = 1. - up;
    float fold = sin(position.x * 3.1 + sin(position.z * 2.3) * 1.4) * .5 + sin(position.z * 4.7 + position.x * 1.7) * .5;
    float near = max(0., 1. - abs(abs(position.x) - 2.5) / 2.2) * max(0., 1. - abs(position.z) / 3.3);
    float wave = sin(position.x * 2.4 + uTime * 2.6 + position.z * 1.3) * sin(position.z * 1.9 - uTime * 1.9);
    vec3 transformed = vec3(position.x * mix(.82, 1., up), mix(.1 + fold * .06, tall, pow(up, mix(1.9, .8, near))) + wave * (.022 + .4 * up * loose * 1.6), position.z * mix(.8, 1., up));`;
  cloth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: time, uRaise: raise, uGlow: glow });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime, uRaise; varying vec3 vAt;").replace("#include <begin_vertex>", `${lift} vAt = position;`).replace("#include <beginnormal_vertex>", "vec3 objectNormal = normalize(mix(vec3(cos(position.x * 3.1) * .4, 1., cos(position.z * 4.7) * .4), normal, smoothstep(0., 1., uRaise)));");
    // Lamps under the cloth shine through it, stronger near the poles. Seams run across the sail.
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uGlow; varying vec3 vAt;").replace("#include <emissivemap_fragment>", "float seam = smoothstep(.0, .035, abs(fract(vAt.x / 1.4 + .5) - .5) * 1.4); float lamp = exp(-length(vec2(abs(vAt.x) - 2.5, vAt.z)) * .5); totalEmissiveRadiance += vec3(1., .56, .24) * uGlow * (.16 + lamp * .75) * mix(.55, 1., seam); diffuseColor.rgb *= mix(.8, 1., seam);");
  };
  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  depth.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uTime: time, uRaise: raise }); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime, uRaise;").replace("#include <begin_vertex>", lift); };
  const tent = mesh(sheet, cloth); tent.customDepthMaterial = depth; tent.frustumCulled = false;

  const poles: THREE.Mesh[] = [];
  for (const x of PEAKS) { const p = mesh(new THREE.CylinderGeometry(0.06, 0.075, TOP + 0.1, 18).translate(0, (TOP + 0.1) / 2, 0), wood, x, 0, 0); poles.push(p); }
  const rope = new THREE.MeshStandardMaterial({ color: 0xd9c7a2, roughness: 1 }), edge: [number, number, number, number][] = [];
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) edge.push([-A + i * 2.8, s * B, 0, s]);
  edge.push([-A, 0, -1, 0], [A, 0, 1, 0]);
  const ties = new THREE.Group(); root.add(ties);
  for (const [x, z, dx, dz] of edge) {
    poles.push(mesh(new THREE.CylinderGeometry(0.035, 0.04, EDGE, 12).translate(0, EDGE / 2, 0), wood, x, 0, z));
    const cx = Math.abs(x) > A - 0.1 ? Math.sign(x) : dx, a = new THREE.Vector3(x, EDGE - 0.02, z), b = new THREE.Vector3(x + cx * 1.5, 0.02, z + dz * 1.5);
    ties.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, 0.011, 5), rope));
  }

  /* One long table. */
  const LEN = 8.4, WIDE = 0.98, HIGH = 0.76, table = new THREE.Group(), feast = new THREE.Group(); feast.position.z = 1.32; feast.add(table); root.add(feast);
  const drop = new THREE.PlaneGeometry(1, 1, 220, 10), linen = new THREE.MeshPhysicalMaterial({ color: 0x7a1537, roughness: 0.9, side: THREE.DoubleSide, sheen: 0.5, sheenColor: new THREE.Color(0xff9fb8) });
  const skirt = (len: number) => { const g = drop.clone(), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * len, v = 0.5 - p.getY(i); p.setXYZ(i, x, -v * 0.6, (Math.sin(x * 11 + Math.sin(x * 3.1) * 2) * 0.035 + 0.03) * v); } g.computeVertexNormals(); return g; };
  mesh(new RoundedBoxGeometry(LEN, 0.05, WIDE, 3, 0.02), linen, 0, HIGH - 0.025, 0, table);
  for (const s of [-1, 1]) { const l = mesh(skirt(LEN), linen, 0, HIGH - 0.012, (s * WIDE) / 2, table); if (s < 0) l.rotation.y = Math.PI; const e = mesh(skirt(WIDE), linen, (s * LEN) / 2, HIGH - 0.012, 0, table); e.rotation.y = (s * Math.PI) / 2; }
  mesh(new RoundedBoxGeometry(LEN + 0.02, 0.012, 0.3, 2, 0.005), new THREE.MeshStandardMaterial({ color: 0xe98a1c, roughness: 0.95 }), 0, HIGH + 0.004, 0, table);

  type Spot = { x: number; y: number; z: number; r: number; s: number; from: number };
  const q = new THREE.Object3D(), sets: { m: THREE.InstancedMesh; spots: Spot[]; hop: number }[] = [];
  const many = (g: THREE.BufferGeometry, m: THREE.Material, spots: Spot[], hop = 0.5, shadow = true) => { const o = new THREE.InstancedMesh(g, m, spots.length); o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; feast.add(o); sets.push({ m: o, spots, hop }); return o; };

  const bar = (w: number, h: number, d: number, x: number, y: number, z: number) => boxUV(new RoundedBoxGeometry(w, h, d, 2, 0.01), 0.5).translate(x, y, z), rod = (r: number, h: number, x: number, y: number, z: number, tilt = 0) => new THREE.CylinderGeometry(r, r * 0.82, h, 10).rotateX(tilt).translate(x, y, z).toNonIndexed();
  const flat = (g: THREE.BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!["position", "normal", "uv"].includes(k)) n.deleteAttribute(k); return n; };
  const chair = mergeGeometries([bar(0.42, 0.035, 0.41, 0, 0.46, 0), rod(0.017, 0.46, -0.18, 0.23, -0.17), rod(0.017, 0.46, 0.18, 0.23, -0.17), rod(0.018, 0.95, -0.19, 0.47, 0.2, 0.08), rod(0.018, 0.95, 0.19, 0.47, 0.2, 0.08), bar(0.42, 0.075, 0.022, 0, 0.9, 0.238), bar(0.38, 0.03, 0.02, 0, 0.6, 0.21), ...[-0.12, -0.04, 0.04, 0.12].map((x) => rod(0.009, 0.3, x, 0.75, 0.224, 0.08)), bar(0.34, 0.02, 0.02, 0, 0.2, -0.17), bar(0.34, 0.02, 0.02, 0, 0.25, 0.17)].map(flat))!;
  const seats: { x: number; s: number; i: number }[] = []; for (let i = 0; i < 12; i++) for (const s of [-1, 1]) seats.push({ x: -LEN / 2 + 0.42 + i * ((LEN - 0.84) / 11), s, i: i * 2 + (s + 1) / 2 });
  many(chair, solid(surfaces.make(RECIPES.planks), { color: 0xb98450 }), seats.map(({ x, s, i }) => ({ x: x + (rnd(i) - 0.5) * 0.04, y: 0, z: s * (0.78 + rnd(i + 9) * 0.06), r: (s > 0 ? 0 : Math.PI) + (rnd(i + 5) - 0.5) * 0.16, s: 1, from: 0.05 + (x / LEN + 0.5) * 0.5 })), 1.1);
  const turn = (pts: number[][], n = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
  const put = (dx: number, z: number, s = 1, late = 0) => seats.map((c) => ({ x: c.x + dx * c.s, y: HIGH + 0.002, z: c.s * z, r: 0, s, from: 0.36 + (c.x / LEN + 0.5) * 0.34 + late }));
  many(turn([[0, 0.006], [0.085, 0.006], [0.135, 0.02], [0.138, 0.024], [0.09, 0.013], [0, 0.013]]), white, put(0, 0.32), 0.3);
  // Napkins: a folded square with a second fold on top.
  many(mergeGeometries([new RoundedBoxGeometry(0.15, 0.012, 0.11, 3, 0.005).rotateY(0.5).translate(0, 0.02, 0), new RoundedBoxGeometry(0.15, 0.011, 0.055, 3, 0.005).rotateY(0.5).translate(0.008, 0.032, 0.014), new THREE.TorusGeometry(0.03, 0.006, 8, 24).scale(1, 0.55, 1).rotateY(0.5 + Math.PI / 2).translate(0, 0.028, 0)].map(flat))!, new THREE.MeshStandardMaterial({ color: 0xffb8c9, roughness: 1 }), put(0.0, 0.31, 1, 0.05), 0.3);
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transparent: true, opacity: 0.22, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  many(turn([[0, 0.002], [0.034, 0.003], [0.005, 0.012], [0.005, 0.095], [0.032, 0.125], [0.041, 0.17], [0.034, 0.215]], 28), glass, put(0.16, 0.23, 1, 0.04), 0.3, false);
  const steel = new THREE.MeshStandardMaterial({ color: 0xd8c08a, metalness: 1, roughness: 0.25 });
  many(new RoundedBoxGeometry(0.012, 0.004, 0.19, 2, 0.002), steel, [...put(0.175, 0.33, 1, 0.03), ...put(-0.175, 0.33, 1, 0.03)], 0.2);

  // Marigolds and dahlias: tight pompoms of petals.
  const pom = new THREE.IcosahedronGeometry(1, 5), pp = pom.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < pp.count; i++) { v.fromBufferAttribute(pp, i).normalize(); const a = Math.atan2(v.z, v.x), b = Math.asin(v.y), petal = Math.sin(a * 13 + Math.floor(b * 7) * 1.7) * Math.sin(b * 22); v.multiplyScalar(0.86 + petal * 0.16); v.y *= 0.72; pp.setXYZ(i, v.x, v.y, v.z); }
  pom.computeVertexNormals();
  const blooms: Spot[] = [], greens: Spot[] = [];
  for (let c = 0; c < 9; c++) { const cx = -LEN / 2 + 0.55 + c * ((LEN - 1.1) / 8); for (let i = 0; i < 15; i++) { const a = rnd(c * 40 + i) * 6.28, r = Math.sqrt(rnd(c * 40 + i + 300)) * 0.2; blooms.push({ x: cx + Math.cos(a) * r * 1.25, y: HIGH + 0.2 - r * 0.62 + rnd(i + c) * 0.05, z: Math.sin(a) * r * 0.75, r: a, s: 0.034 + rnd(c * 9 + i + 70) * 0.036, from: 0.55 + (c / 9) * 0.3 }); } for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; greens.push({ x: cx + Math.cos(a) * 0.22, y: HIGH + 0.07, z: Math.sin(a) * 0.13, r: -a, s: 1, from: 0.54 + (c / 9) * 0.3 }); } }
  const flowers = many(pom, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }), blooms, 0.4); blooms.forEach((_, i) => flowers.setColorAt(i, new THREE.Color(PALETTE[Math.floor(rnd(i + 900) * PALETTE.length)])));
  const leaf = new THREE.SphereGeometry(1, 12, 8).scale(0.09, 0.012, 0.03).rotateZ(0.5); many(leaf, new THREE.MeshStandardMaterial({ color: 0x47602a, roughness: 0.8 }), greens, 0.3);

  // Candles in glass, two for every gap between the flowers.
  const wicks: Spot[] = []; for (let c = 0; c < 8; c++) for (const s of [-1, 1]) wicks.push({ x: -LEN / 2 + 1.05 + c * ((LEN - 1.1) / 8) + s * 0.1, y: HIGH + 0.01, z: s * 0.09, r: 0, s: 0.8 + rnd(c + s) * 0.4, from: 0.7 + (c / 8) * 0.18 });
  const wax = new THREE.MeshStandardMaterial({ color: 0xffe9c4, emissive: 0xff9a3c, emissiveIntensity: 0, roughness: 0.6 }), flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 3.1, 0.9) });
  many(new THREE.CylinderGeometry(0.03, 0.03, 0.11, 18).translate(0, 0.055, 0), wax, wicks, 0.3); many(new THREE.CylinderGeometry(0.048, 0.044, 0.17, 24, 1, true).translate(0, 0.085, 0), glass, wicks, 0.3, false);
  const flames = many(new THREE.SphereGeometry(0.011, 10, 10).scale(1, 2.1, 1).translate(0, 0.137, 0), flame, wicks, 0.3, false);

  /* String lights from the tops of the tent to posts out on the lawn. */
  const posts: [number, number][] = [[-9.6, 6.4], [-3.6, 7.8], [3.6, 7.8], [9.6, 6.4], [-10.4, -0.5], [10.4, -0.5]], bulbs: THREE.Vector3[] = [], wires: THREE.BufferGeometry[] = [];
  const hang = (a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number) => { const c = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return a.clone().lerp(b, t).setY(THREE.MathUtils.lerp(a.y, b.y, t) - sag * 4 * t * (1 - t)); })); wires.push(new THREE.TubeGeometry(c, 40, 0.0085, 4)); for (let i = 1; i < n; i++) bulbs.push(c.getPointAt(i / n)); };
  for (const [x, z] of posts) { const post = mesh(new THREE.CylinderGeometry(0.032, 0.042, 3.6, 12).translate(0, 1.8, 0), wood, x, 0, z); poles.push(post); }
  const at = (i: number) => new THREE.Vector3(posts[i][0], 3.55, posts[i][1]), peak = (i: number) => new THREE.Vector3(PEAKS[i], TOP + 0.12, 0);
  hang(peak(0), at(0), 0.75, 21); hang(peak(0), at(1), 0.7, 19); hang(peak(1), at(2), 0.7, 19); hang(peak(1), at(3), 0.75, 21); hang(at(0), at(1), 0.6, 13); hang(at(1), at(2), 0.6, 13); hang(at(2), at(3), 0.6, 13); hang(peak(0), at(4), 0.7, 19); hang(peak(1), at(5), 0.7, 19); hang(new THREE.Vector3(-2.5, 4.1, 0), new THREE.Vector3(2.5, 4.1, 0), 0.75, 15); hang(new THREE.Vector3(-A, EDGE - 0.1, 0), new THREE.Vector3(-2.5, 4.1, 0), 0.3, 9); hang(new THREE.Vector3(2.5, 4.1, 0), new THREE.Vector3(A, EDGE - 0.1, 0), 0.3, 9);
  const wire = mesh(mergeGeometries(wires)!, new THREE.MeshStandardMaterial({ color: 0x1b1512, roughness: 0.8 })), lit = new THREE.InstancedMesh(new THREE.SphereGeometry(0.052, 14, 12).scale(1, 1.2, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbs.length); lit.frustumCulled = false; root.add(lit);
  bulbs.forEach((b, i) => { q.position.set(b.x, b.y - 0.07, b.z); q.rotation.set(0, 0, 0); q.scale.setScalar(1); q.updateMatrix(); lit.setMatrixAt(i, q.matrix); lit.setColorAt(i, new THREE.Color(1, 1, 1)); });

  const tone = new THREE.Color(); let last = -1, lastOn = -1;
  return {
    root, time,
    /** Roof up, table laid and lights on, each from 0 to 1. */
    update(up: number, laid: number, on: number, t: number, still: boolean) {
      time.value = still ? 2 : t; raise.value = up; glow.value = on * 0.62;
      tent.visible = up > 0.001;
      poles.forEach((p, i) => { const k = i >= poles.length - 6 ? clamp((laid - 0.45) * 5) : clamp(up * 1.5 - (i < 2 ? 0 : 0.25 + (i % 5) * 0.03)); p.scale.y = Math.max(0.001, k * k * (3 - 2 * k)); p.visible = k > 0; });
      ties.visible = up > 0.96; const strung = clamp((laid - 0.6) * 10); wire.visible = lit.visible = strung > 0.5;
      if (laid !== last) {
        last = laid; table.visible = laid > 0; const k = clamp(laid / 0.12); table.position.y = (1 - k) * (1 - k) * 1.6; table.scale.set(0.2 + 0.8 * k, 1, 1);
        for (const s of sets) { s.spots.forEach((o, i) => { const u = clamp((laid - o.from) / 0.13), e = 1 - Math.pow(1 - u, 3); q.position.set(o.x, o.y + (1 - e) * s.hop + Math.sin(u * Math.PI) * s.hop * 0.25, o.z); q.rotation.set(0, o.r + (1 - e) * 1.4, 0); q.scale.setScalar(u <= 0 ? 0 : o.s * Math.min(1, u * 3)); q.updateMatrix(); s.m.setMatrixAt(i, q.matrix); }); s.m.instanceMatrix.needsUpdate = true; }
      }
      flames.visible = on > 0.02; wax.emissiveIntensity = on * 0.55;
      if (on !== lastOn) { lastOn = on; bulbs.forEach((b, i) => { const k = clamp(on * 1.7 - (0.5 - b.x / 26) * 0.7), warm = k > 0 ? 0.35 + k * 4.1 : 0.42; lit.setColorAt(i, tone.setRGB(warm, warm * (k > 0 ? 0.52 : 0.95), warm * (k > 0 ? 0.16 : 0.85))); }); lit.instanceColor!.needsUpdate = true; }
    },
    dispose() { surfaces.dispose(); },
  };
}

/** Fireworks drawn as thousands of sparks. Each spark leaves a short tail and falls. */
export function createFireworks(small: boolean) {
  const SHELLS = 7, SPARKS = small ? 130 : 260, TAIL = 9, n = SHELLS * SPARKS * TAIL, a = new Float32Array(n * 4), b = new Float32Array(n * 2);
  let i = 0;
  for (let s = 0; s < SHELLS; s++) for (let k = 0; k < SPARKS; k++) { const y = 1 - (2 * (k + 0.5)) / SPARKS, r = Math.sqrt(1 - y * y), t = k * 2.39996; for (let j = 0; j < TAIL; j++) { a.set([Math.cos(t) * r, y, Math.sin(t) * r, 0.82 + rnd(k + s * 777) * 0.3], i * 4); b.set([s, j / TAIL], i * 2); i++; } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("aDir", new THREE.BufferAttribute(a, 4)); g.setAttribute("aBit", new THREE.BufferAttribute(b, 2));
  const uniforms = { uShell: { value: Array.from({ length: SHELLS }, () => new THREE.Vector4(0, -50, 0, -1)) }, uTint: { value: Array.from({ length: SHELLS }, () => new THREE.Color()) }, uOn: { value: 0 }, uPx: { value: 1 } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms, vertexShader: `attribute vec4 aDir; attribute vec2 aBit; uniform vec4 uShell[${SHELLS}]; uniform vec3 uTint[${SHELLS}]; uniform float uPx; varying vec3 vC;
    void main() { int s = int(aBit.x + .5); vec4 c = uShell[s]; float age = c.w - aBit.y * .34; vec3 p; float light;
      if (c.w < 0.) { float up = clamp(1. + c.w - aBit.y * .16, 0., 1.); p = vec3(c.x + sin(up * 30. + aDir.x) * .05, c.y * (1. - pow(1. - up, 2.)), c.z); light = step(-1., c.w) * (1. - aBit.y) * .16 * step(.93, abs(aDir.y) + .02); }
      else { age = max(age, 0.); p = c.xyz + aDir.xyz * aDir.w * 5.4 * (1. - exp(-age * 1.9)) - vec3(0., .72 * age * age, 0.); light = pow(1. - aBit.y, 1.6) * smoothstep(2.7 * aDir.w, .5, c.w) * (1. + 3. * exp(-c.w * 6.)) * (.75 + .5 * sin(c.w * 40. + aDir.x * 90.) * smoothstep(1., 2., c.w)); }
      vC = mix(uTint[s], vec3(1., .86, .6), exp(-max(c.w, 0.) * 4.) * .8) * light; vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = uPx * (1.4 - aBit.y * .8) * 48. / -v.z; }`, fragmentShader: "varying vec3 vC; uniform float uOn; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vC * smoothstep(.5, .05, d) * 3.4 * uOn, 1.); }" }));
  m.frustumCulled = false;
  const flash = new THREE.PointLight(0xffffff, 0, 60, 1.2), tints = [0xffb02e, 0xff4f8b, 0xc98bff, 0xffe08a, 0xff6a2a, 0x7fd4ff], LOOP = 3.9;
  return {
    points: m, flash, uniforms,
    update(on: number, time: number) {
      uniforms.uOn.value = on; m.visible = on > 0; let best = 0;
      for (let s = 0; s < SHELLS; s++) { const t = time + (s * LOOP) / SHELLS + rnd(s) * 0.3, lap = Math.floor(t / LOOP), k = s * 31 + lap * 7, age = (t - lap * LOOP) - 1; uniforms.uShell.value[s].set((rnd(k) - 0.5) * 21, 9.2 + rnd(k + 1) * 4.8, -8 - rnd(k + 2) * 7, age); uniforms.uTint.value[s].setHex(tints[Math.floor(rnd(k + 3) * tints.length)]); if (age > 0) { const p = Math.exp(-age * 2.6); if (p > best) { best = p; flash.position.copy(uniforms.uShell.value[s] as unknown as THREE.Vector3).setZ(-3); flash.color.copy(uniforms.uTint.value[s]); } } }
      flash.intensity = best * on * 260;
    },
  };
}

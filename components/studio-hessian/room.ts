import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clamp, smooth } from "@/lib/cinema/reel";
import { boxUV, createSurfaces, RECIPES, solid } from "@/lib/cinema/surfaces";

/** The room in metres: X wide to each side, back wall at Z0, open front at Z1, H high. */
export const X = 3.1, Z0 = -2.7, Z1 = 2.9, H = 3.15;

const GRAIN = { size: 1024, bump: 0.35, code: `
  float rings(vec2 u) { float w = fbm(vec2(u.x * 3., u.y * 8.), 8., 4); return sin((u.y * 26. + w * 9.) * 3.14159) * .5 + .5; }
  float high(vec2 u) { return .5 + (fbm(vec2(u.x * 10., u.y * 120.), 120., 4) - .5) * .7 - smoothstep(.75, 1., noise(vec2(u.x * 14., u.y * 220.), 220.)) * .25 + rings(u) * .1; }
  vec3 tint(vec2 u, float h) { vec3 c = mix(vec3(.60, .39, .20), vec3(.42, .245, .115), rings(u) * .55 + (1. - h) * .5); return c * (.86 + .3 * fbm(vec2(u.x * 4., u.y * 30.), 30., 3)); }
  float rough(vec2 u, float h) { return .46 + .26 * (1. - h); }` };
const GLAZE = { size: 512, bump: 0.5, code: `
  float high(vec2 u) { return .5 + (fbm(u * 3., 3., 4) - .5) * .8 - smoothstep(.72, .8, noise(u * 34., 34.)) * .12; }
  vec3 tint(vec2 u, float h) { return vec3(.62 + (fbm(u * 5., 5., 4) - .5) * 1.1 + .2); }
  float rough(vec2 u, float h) { return .12 + .1 * fbm(u * 9., 9., 3); }` };

const rnd = (n: number) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const land = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));

/** Normals that ignore the seams between the faces of a box, so soft things stay soft. */
function soften(g: THREE.BufferGeometry) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal as THREE.BufferAttribute, sums = new Map<string, THREE.Vector3>(), key = (i: number) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), v = sums.get(k) ?? new THREE.Vector3(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); sums.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = sums.get(key(i))!.clone().normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

/** A filled cushion: fat in the middle, thin at the seams, never perfectly even. */
function pillow(w: number, h: number, d: number, seed = 1, sharp = 5) {
  const g = new THREE.BoxGeometry(2, 2, 2, 22, 8, 22), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), edge = (1 - Math.pow(Math.abs(x), sharp)) * (1 - Math.pow(Math.abs(z), sharp));
    const fat = 0.42 + 0.58 * Math.pow(Math.max(edge, 0), 0.42), dent = Math.sin(x * 2.3 + seed * 4) * Math.sin(z * 1.9 + seed * 7) * 0.045 + Math.sin(x * 9 + z * 4 + seed) * 0.008;
    const pull = 1 - 0.035 * (Math.abs(y) < 0.99 ? 0 : 1);
    p.setXYZ(i, (x * pull * w) / 2, ((y * fat + (y > 0 ? dent : 0)) * h) / 2, (z * pull * d) / 2);
  }
  return soften(g);
}

export type Photos = Record<"linen" | "marble" | "boucle", THREE.Texture>;

export function createRoom(renderer: THREE.WebGLRenderer, small: boolean, photos: Photos) {
  const root = new THREE.Group(), surfaces = createSurfaces(renderer, small), extra: THREE.Texture[] = [];
  const grain = surfaces.make(GRAIN), glaze = surfaces.make(GLAZE), plaster = surfaces.make(RECIPES.plaster);
  const oak = new THREE.MeshStandardMaterial({ ...grain, roughness: 1 }), wall = solid(plaster, { color: 0xf1e0cb, weather: 0.08, normalScale: new THREE.Vector2(0.38, 0.38) }), dark = new THREE.MeshStandardMaterial({ color: 0x0c0907, roughness: 1 });
  const photo = (t: THREE.Texture, o: THREE.MeshPhysicalMaterialParameters & { bump?: number } = {}) => { const { bump = 1, ...rest } = o; return new THREE.MeshPhysicalMaterial({ map: t, bumpMap: t, bumpScale: bump, roughness: 0.9, ...rest }); };
  // The linen photo is rust. Dividing its own colour out leaves only the weave, so it can be dyed.
  const linen = photo(photos.linen, { bump: 2.4, sheen: 0.5, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffd9b8) }), oat = photo(photos.linen, { bump: 1.6, side: THREE.DoubleSide });
  const dye = (m: THREE.MeshPhysicalMaterial, tint: { value: THREE.Color }) => { m.onBeforeCompile = (s) => { s.uniforms.uDye = tint; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uDye;").replace("#include <map_fragment>", "#include <map_fragment>\nfloat weave = dot(diffuseColor.rgb, vec3(.6, .3, .1)) / .235; diffuseColor.rgb = uDye * mix(.55, 1.15, clamp(weave * .72, 0., 1.4));"); }; };
  const sofaDye = { value: new THREE.Color() }, tileDye = { value: new THREE.Color() };
  dye(linen, sofaDye); dye(oat, { value: new THREE.Color(0xd9c8a6) });
  oat.customProgramCacheKey = linen.customProgramCacheKey = () => "dyed";
  const marble = photo(photos.marble, { bump: 0, roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.1 }), wool = photo(photos.boucle, { bump: 7, roughness: 1, sheen: 0.6, sheenColor: new THREE.Color(0xfff2dc) });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb98d4a, metalness: 1, roughness: 0.32 });
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
  const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0.012, tile = 1) => mesh(boxUV(r ? new RoundedBoxGeometry(w, h, d, 4, r) : new THREE.BoxGeometry(w, h, d), tile), m, x, y, z);

  /* Floor: every block is its own piece of wood. */
  const L = 0.62, B = 0.124, spots: { x: number; z: number; r: number; d: number }[] = [], turn = Math.PI / 4;
  for (let k = -70; k < 70; k++) for (let m = -9; m < 9; m++) for (const v of [0, 1]) {
    const ax = k * B + m * L, ay = k * B - m * L, cx = v ? ax + L + B / 2 : ax + L / 2, cy = v ? ay + B - L / 2 : ay + B / 2;
    const x = cx * Math.cos(turn) - cy * Math.sin(turn), z = cx * Math.sin(turn) + cy * Math.cos(turn) + 0.1;
    if (Math.abs(x) > X + 0.3 || z < Z0 - 0.3 || z > Z1 + 0.3) continue;
    spots.push({ x, z, r: -(turn + (v ? Math.PI / 2 : 0)), d: Math.hypot(x * 0.8, z - 0.2) / 4.6 });
  }
  const plank = new RoundedBoxGeometry(L - 0.003, 0.045, B - 0.003, 2, 0.004), pp = plank.attributes.position, pu = plank.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < pp.count; i++) pu.setXY(i, pp.getX(i) * 0.55, (pp.getZ(i) + pp.getY(i)) * 0.55);
  const shift = new Float32Array(spots.length * 2); spots.forEach((_, i) => { shift[i * 2] = rnd(i); shift[i * 2 + 1] = rnd(i + 500); });
  plank.setAttribute("aShift", new THREE.InstancedBufferAttribute(shift, 2));
  const boards = new THREE.MeshPhysicalMaterial({ ...grain, roughness: 1, clearcoat: 0.12, clearcoatRoughness: 0.35 });
  boards.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aShift; varying vec3 vAt;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv += aShift; vNormalMapUv += aShift; vRoughnessMapUv += aShift; vAoMapUv += aShift;").replace("#include <project_vertex>", "#include <project_vertex>\nvAt = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt;").replace("#include <clipping_planes_fragment>", `if (vAt.y < .03 && (abs(vAt.x) > ${X.toFixed(2)} || vAt.z < ${Z0.toFixed(2)} || vAt.z > ${Z1.toFixed(2)})) discard;`);
  };
  const floor = new THREE.InstancedMesh(plank, boards, spots.length);
  floor.castShadow = floor.receiveShadow = true; floor.frustumCulled = false;
  const tone = new THREE.Color(); spots.forEach((_, i) => { const v = 0.78 + rnd(i + 9) * 0.42; floor.setColorAt(i, tone.setRGB(v * 1.02, v, v * (0.92 + rnd(i + 77) * 0.12))); });
  const slab = box(X * 2, 0.16, Z1 - Z0, solid(surfaces.make(RECIPES.concrete), { color: 0xb9ab97 }), 0, -0.105, (Z0 + Z1) / 2, 0);
  root.add(floor, slab);

  /* Chimney: hand made tiles, each at its own small angle, so each catches the window differently. */
  const T = 0.132, CW = T * 14, CD = 0.42, CX = 1.35, HOLE = { w: T * 7, h: T * 6 }, tiles: { x: number; y: number; z: number; r: number; d: number }[] = [];
  const rows = Math.ceil(H / T);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < 14; i++) { const x = (i + 0.5) * T - CW / 2, y = (j + 0.5) * T; if (Math.abs(x) < HOLE.w / 2 && y < HOLE.h) continue; tiles.push({ x: CX + x, y, z: Z0 + CD, r: 0, d: (j / rows) * 0.72 + rnd(i + j * 14) * 0.28 }); }
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) tiles.push({ x: CX + (s * CW) / 2, y: (j + 0.5) * T, z: Z0 + (i + 0.5) * T, r: (s * Math.PI) / 2, d: (j / rows) * 0.72 + rnd(i + j * 3 + 900) * 0.28 });
  }
  const tileGeo = new RoundedBoxGeometry(T - 0.004, T - 0.004, 0.016, 3, 0.005), tileMat = new THREE.MeshPhysicalMaterial({ ...glaze, color: 0xffffff, roughness: 1, clearcoat: 1, clearcoatRoughness: 0.06, normalScale: new THREE.Vector2(0.7, 0.7) });
  tileMat.onBeforeCompile = (s) => { s.uniforms.uDye = tileDye; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uDye;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= uDye * 1.9;"); };
  const tiled = new THREE.InstancedMesh(tileGeo, tileMat, tiles.length); tiled.castShadow = tiled.receiveShadow = true; tiled.frustumCulled = false;
  tiles.forEach((_, i) => { const v = 0.72 + rnd(i + 31) * 0.62; tiled.setColorAt(i, tone.setRGB(v, v * (0.94 + rnd(i) * 0.12), v * (0.86 + rnd(i + 3) * 0.24))); });
  const grout = solid(plaster, { color: 0xcfc3a4 }), chimney = new THREE.Group();
  const side = (CW - HOLE.w) / 2;
  chimney.add(box(side, H, CD - 0.02, grout, CX - CW / 2 + side / 2, H / 2, Z0 + CD / 2 - 0.012, 0), box(side, H, CD - 0.02, grout, CX + CW / 2 - side / 2, H / 2, Z0 + CD / 2 - 0.012, 0), box(HOLE.w, H - HOLE.h, CD - 0.02, grout, CX, HOLE.h + (H - HOLE.h) / 2, Z0 + CD / 2 - 0.012, 0), box(HOLE.w, HOLE.h, 0.02, dark, CX, HOLE.h / 2, Z0 + 0.02, 0), box(CW + 0.16, 0.06, 0.62, marble, CX, 0.03, Z0 + CD + 0.18, 0.008, 1.6));
  root.add(chimney, tiled);

  /* Walls, with a tall window on the left for the sun. */
  const W0 = -1.15, W1 = 0.75, WB = 0.32, WT = 2.72, walls = new THREE.Group(), thick = 0.22;
  walls.add(box(X * 2 + thick * 2, H, thick, wall, 0, H / 2, Z0 - thick / 2, 0, 2.4), box(thick, H, Z1 - Z0, wall, X + thick / 2, H / 2, (Z0 + Z1) / 2, 0, 2.4));
  const lx = -X - thick / 2;
  walls.add(box(thick, H, W0 - Z0, wall, lx, H / 2, (Z0 + W0) / 2, 0, 2.4), box(thick, H, Z1 - W1, wall, lx, H / 2, (Z1 + W1) / 2, 0, 2.4), box(thick, WB, W1 - W0, wall, lx, WB / 2, (W0 + W1) / 2, 0, 2.4), box(thick, H - WT, W1 - W0, wall, lx, (H + WT) / 2, (W0 + W1) / 2, 0, 2.4));
  const paint = new THREE.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.5 }), skirt = solid(plaster, { color: 0xd8c3ab });
  for (const z of [W0 + 0.03, (W0 + W1) / 2, W1 - 0.03]) walls.add(box(0.06, WT - WB, 0.055, paint, lx, (WT + WB) / 2, z, 0.004));
  for (const y of [WB + 0.03, WB + 0.82, WB + 1.6, WT - 0.03]) walls.add(box(0.05, 0.045, W1 - W0, paint, lx, y, (W0 + W1) / 2, 0.004));
  walls.add(box(0.36, 0.045, W1 - W0 + 0.14, marble, -X + 0.03, WB - 0.01, (W0 + W1) / 2, 0.006, 1.4));
  walls.add(box(X * 2, 0.13, 0.024, skirt, 0, 0.065, Z0 + 0.012, 0.004), box(0.024, 0.13, Z1 - Z0, skirt, X - 0.012, 0.065, (Z0 + Z1) / 2, 0.004));
  const ceiling = mesh(new THREE.PlaneGeometry(X * 2 + 0.5, Z1 - Z0 + 1).rotateX(Math.PI / 2), wall, 0, H, 0); ceiling.castShadow = false; walls.add(ceiling);
  walls.add(box(X * 2, 0.09, 0.09, skirt, 0, H - 0.045, Z0 + 0.045, 0.02), box(0.09, 0.09, Z1 - Z0, skirt, X - 0.045, H - 0.045, (Z0 + Z1) / 2, 0.02));
  // Nobody sees these two, but they keep the sun from coming in through the open front.
  const block = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  const flap = mesh(new THREE.PlaneGeometry(6, H).rotateY(Math.PI / 2), block, -X - thick, H / 2, Z1 + 3), roof = mesh(new THREE.PlaneGeometry(X * 2 + 0.6, 9), block, 0, H + 0.05, 1.8);
  roof.rotation.x = Math.PI / 2; walls.add(flap, roof);
  root.add(walls);

  /* Furniture. Each piece knows when it arrives. */
  const things: { o: THREE.Object3D; at: number; drop: number; y: number }[] = [];
  const bring = (o: THREE.Object3D, at: number, drop = 2.6) => { things.push({ o, at, drop, y: o.position.y }); root.add(o); return o; };
  const SX = -1.05, SZ = -1.98;
  const uvd = (g: THREE.BufferGeometry, s: number) => boxUV(g, s);
  const rug = mesh(uvd(new RoundedBoxGeometry(3.1, 0.022, 2.1, 2, 0.008), 1), wool, -0.35, 0.036, -0.28); bring(rug, 0.0, 1.6);
  const base = new THREE.Group(); base.position.set(SX, 0, SZ);
  base.add(mesh(uvd(soften(new RoundedBoxGeometry(2.5, 0.24, 0.98, 5, 0.06)), 0.7), linen, 0, 0.25, 0));
  for (const [x, z] of [[-1.12, 0.38], [1.12, 0.38], [-1.12, -0.38], [1.12, -0.38]]) base.add(mesh(new THREE.CylinderGeometry(0.026, 0.018, 0.13, 16), oak, x, 0.08, z));
  bring(base, 0.08);
  [-1, 1].forEach((s, i) => { bring(mesh(uvd(pillow(1.06, 0.27, 0.86, i + 1, 9), 0.7), linen, SX + s * 0.525, 0.49, SZ + 0.05), 0.2 + i * 0.06); const back = mesh(uvd(pillow(1.02, 0.3, 0.58, i + 5, 7), 0.7), linen, SX + s * 0.52, 0.8, SZ - 0.33); back.rotation.x = 1.34; bring(back, 0.32 + i * 0.06); });
  [-1, 1].forEach((s, i) => { const arm = mesh(uvd(pillow(0.96, 0.24, 0.5, i + 9, 8), 0.7), linen, SX + s * 1.18, 0.5, SZ); arm.rotation.set(Math.PI / 2, 0, Math.PI / 2, "YXZ"); bring(arm, 0.28 + i * 0.05); });
  const p1 = mesh(uvd(pillow(0.5, 0.2, 0.5, 21, 5), 1), wool, SX - 0.78, 0.83, SZ + 0.02); p1.rotation.set(1.12, 0.1, 0.32); bring(p1, 0.46);
  const p2 = mesh(uvd(pillow(0.46, 0.18, 0.46, 24, 5), 0.8), oat, SX + 0.8, 0.8, SZ + 0.04); p2.rotation.set(1.14, -0.1, -0.24); bring(p2, 0.5);

  // The marble table: one round slab on a drum of the same stone.
  const round = (r: number, h: number, bevel = 0.02) => { const pts = [new THREE.Vector2(0, 0), new THREE.Vector2(r - bevel, 0)]; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * Math.PI; pts.push(new THREE.Vector2(r - bevel + Math.cos(a) * bevel, h / 2 + Math.sin(a) * (h / 2))); } pts.push(new THREE.Vector2(r - bevel, h), new THREE.Vector2(0, h)); return boxUV(new THREE.LatheGeometry(pts, 72), 1.1); };
  const drum = mesh(round(0.24, 0.31), marble, -0.25, 0.046, -0.22), top = mesh(round(0.56, 0.055), marble, -0.25, 0.356, -0.22); bring(drum, 0.54); bring(top, 0.62);
  const bowl = mesh(new THREE.LatheGeometry([[0, 0], [0.05, 0], [0.13, 0.045], [0.16, 0.1], [0.152, 0.1], [0.12, 0.05], [0, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 48), solid(plaster, { color: 0x6a5a48 }), -0.42, 0.41, -0.1); bring(bowl, 0.72, 1.6);
  const books = new THREE.Group(); books.position.set(-0.05, 0.411, -0.36); [[0.27, 0.034, 0.2, 0x4a5226, 0.2], [0.24, 0.028, 0.17, 0xc9b48c, 0.05], [0.2, 0.03, 0.15, 0x7a2f1a, -0.15]].reduce((y, [w, h, d, c, r]) => { const b = box(w, h, d, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }), 0, y + h / 2, 0, 0.003); b.rotation.y = r; books.add(b); return y + h; }, 0); bring(books, 0.75, 1.6);

  // The bouclé chair: a round seat inside one bent back.
  const chair = new THREE.Group(); chair.position.set(1.72, 0, 0.15); chair.rotation.y = -0.82;
  const seat = mesh(uvd(soften(new THREE.CylinderGeometry(0.4, 0.42, 0.22, 48, 4)), 0.8), wool, 0, 0.33, 0); chair.add(mesh(round(0.4, 0.2, 0.09), wool, 0, 0.27, 0.02));
  seat.geometry.dispose();
  const arc = new THREE.Shape(), a0 = -0.35, a1 = Math.PI + 0.35; arc.absarc(0, 0, 0.5, a0, a1, false); arc.absarc(Math.cos(a1) * 0.43, Math.sin(a1) * 0.43, 0.07, a1, a1 + Math.PI, false); arc.absarc(0, 0, 0.36, a1, a0, true);
  const bent = new THREE.ExtrudeGeometry(arc, { depth: 0.36, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.07, bevelSegments: 8, curveSegments: 48 }).rotateX(-Math.PI / 2);
  chair.add(mesh(uvd(bent, 0.8), wool, 0, 0.28, 0));
  for (const a of [0.7, 2.44, 3.9, 5.5]) chair.add(mesh(new THREE.CylinderGeometry(0.024, 0.017, 0.24, 14), oak, Math.cos(a) * 0.32, 0.13, -Math.sin(a) * 0.32));
  bring(chair, 0.6);

  // Side table and lamp.
  bring(box(0.42, 0.44, 0.42, marble, SX - 1.62, 0.245, SZ + 0.02, 0.01, 0.8), 0.66);
  const shade = new THREE.MeshPhysicalMaterial({ color: 0xf7ead2, emissive: 0xffb25e, emissiveIntensity: 0, roughness: 0.32, side: THREE.DoubleSide });
  const lamp = new THREE.Group(); lamp.position.set(SX - 1.62, 0.465, SZ + 0.02);
  const cap: THREE.Vector2[] = []; for (let i = 0; i <= 20; i++) { const a = (i / 20) * Math.PI * 0.55; cap.push(new THREE.Vector2(Math.sin(a) * 0.19, 0.3 + Math.cos(a) * 0.13)); }
  lamp.add(mesh(new THREE.LatheGeometry(cap, 56), shade), mesh(new THREE.LatheGeometry([[0, 0], [0.1, 0], [0.1, 0.02], [0.045, 0.06], [0.036, 0.2], [0.05, 0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 40), brass)); lamp.children[0].castShadow = false; bring(lamp, 0.78, 1.8);

  // A picture, a tall vase with branches, and linen at the window.
  const c = document.createElement("canvas"); c.width = 640; c.height = 860; const g = c.getContext("2d")!;
  g.fillStyle = "#e5d5b6"; g.fillRect(0, 0, 640, 860); g.fillStyle = "#8f3618"; g.beginPath(); g.ellipse(250, 300, 170, 210, 0.3, 0, 7); g.fill(); g.fillStyle = "#3d4420"; g.beginPath(); g.moveTo(90, 860); g.bezierCurveTo(120, 480, 430, 620, 470, 330); g.bezierCurveTo(620, 500, 560, 700, 600, 860); g.fill(); g.fillStyle = "#d59a3c"; g.beginPath(); g.arc(470, 190, 66, 0, 7); g.fill(); g.strokeStyle = "#2a1d18"; g.lineWidth = 7; g.beginPath(); g.moveTo(60, 700); g.bezierCurveTo(240, 560, 360, 790, 590, 610); g.stroke();
  for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${i % 2 ? 255 : 40},${i % 2 ? 245 : 25},${i % 2 ? 220 : 15},.05)`; g.fillRect(Math.random() * 640, Math.random() * 860, 9, 2); }
  const art = new THREE.CanvasTexture(c); art.colorSpace = THREE.SRGBColorSpace; extra.push(art);
  const frame = new THREE.Group(); frame.position.set(SX, 1.86, Z0 + 0.03); frame.add(box(0.98, 1.3, 0.045, oak, 0, 0, 0, 0.006, 1.4), mesh(new THREE.PlaneGeometry(0.9, 1.22), new THREE.MeshStandardMaterial({ map: art, roughness: 0.95 }), 0, 0, 0.026)); bring(frame, 0.7, 1.7);

  const vase = new THREE.Group(); vase.position.set(2.62, 0.024, -1.75);
  vase.add(mesh(new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.19, 0.14], [0.2, 0.3], [0.12, 0.46], [0.07, 0.52], [0.085, 0.57], [0.07, 0.565], [0.055, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 56), solid(plaster, { color: 0x8a5a3c })));
  const leafShape = new THREE.Shape(); leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(0.024, 0.04, 0, 0.105); leafShape.quadraticCurveTo(-0.024, 0.04, 0, 0);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x66713a, roughness: 0.7, side: THREE.DoubleSide }), twig = new THREE.MeshStandardMaterial({ color: 0x4d3826, roughness: 0.95 }), leaves = new THREE.InstancedMesh(new THREE.ShapeGeometry(leafShape, 6), leafMat, 260), o = new THREE.Object3D(); leaves.castShadow = true;
  let n = 0;
  for (let b = 0; b < 7; b++) { const a = b * 0.9 + 0.4, far = 0.26 + rnd(b) * 0.3, high = 1.1 + rnd(b + 5) * 0.75, curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.3, 0), new THREE.Vector3(Math.cos(a) * far * 0.3, high * 0.62, Math.sin(a) * far * 0.3), new THREE.Vector3(Math.cos(a) * far * 0.75, high * 0.9, Math.sin(a) * far * 0.75), new THREE.Vector3(Math.cos(a) * far * 1.2, high, Math.sin(a) * far * 1.2)]); vase.add(mesh(new THREE.TubeGeometry(curve, 24, 0.0065, 6), twig)); for (let k = 0; k < 37 && n < 260; k++) { curve.getPointAt(0.34 + (k / 37) * 0.66, o.position); o.rotation.set(rnd(n) * 2.4 - 0.7, rnd(n + 40) * 6.28, rnd(n + 80) * 2 - 1); o.scale.setScalar(0.75 + rnd(n + 3) * 0.75); o.updateMatrix(); leaves.setMatrixAt(n++, o.matrix); } }
  vase.add(leaves); bring(vase, 0.74, 2);

  const drape = (w: number) => { const q = new THREE.PlaneGeometry(w, 2.86, 90, 24), p = q.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), low = (1.43 - y) / 2.86; p.setZ(i, Math.sin(x * 46 + Math.sin(y * 1.4) * 0.5) * (0.03 + low * 0.022) + Math.sin(x * 17 + y) * 0.014 * low); } q.computeVertexNormals(); return uvd(q, 1); };
  [[-1.42, 0.62], [1.02, 0.62]].forEach(([z, w], i) => { const d = mesh(drape(w), oat, -X + 0.13, 1.5, z); d.rotation.y = Math.PI / 2; bring(d, 0.64 + i * 0.05, 3); });
  const rail = mesh(new THREE.CylinderGeometry(0.012, 0.012, 3.3, 12).rotateX(Math.PI / 2), brass, -X + 0.13, 2.94, -0.2); bring(rail, 0.62, 3);

  // Logs and a fire that is lit at the end.
  const logs = new THREE.Group(); logs.position.set(CX, 0.06, Z0 + 0.24); [[-0.1, 0.05, 0.05, 0.12], [0.12, 0.05, 0.03, -0.15], [0.01, 0.13, 0.0, 0.42]].forEach(([x, y, z, r]) => { const l = mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.5, 14).rotateZ(Math.PI / 2), twig, x, y, z); l.rotation.y = r; logs.add(l); }); bring(logs, 0.7, 0.4);
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.66).translate(0, 0.33, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uOn: { value: 0 } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `varying vec2 vUv; uniform float uTime, uOn; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() { vec2 p = vUv; float t = uTime * 1.5; float d = n(vec2(p.x * 6., p.y * 3. - t * 1.7)) * .55 + n(vec2(p.x * 13., p.y * 7. - t * 3.1)) * .3 + n(vec2(p.x * 26., p.y * 14. - t * 4.6)) * .15; float w = 1. - abs(p.x - .5) * 2.; float f = smoothstep(.0, .55, w) * (1.15 - p.y * 1.25) + (d - .5) * 1.1 - .28; f = smoothstep(.0, .62, f) * smoothstep(0., .06, p.y); vec3 c = mix(vec3(.9, .12, .01), vec3(1., .62, .14), smoothstep(.2, .85, f)); c = mix(c, vec3(1., .93, .6), smoothstep(.8, 1.05, f)); gl_FragColor = vec4(c * f * 2.6 * uOn, 1.); }` }));
  fire.position.set(CX, 0.08, Z0 + 0.3); root.add(fire);

  const q = new THREE.Object3D();
  let lastFloor = -1, lastTile = -1;
  return {
    root, sofaDye, tileDye, shade,
    fire: new THREE.Vector3(CX, 0.42, Z0 + 0.6), lampAt: new THREE.Vector3(SX - 1.62, 0.86, SZ + 0.12),
    /** All values run from 0 to 1: blocks laid, walls up, tiles set, furniture in, evening. */
    update(laid: number, up: number, set: number, furnished: number, evening: number, time: number) {
      if (laid !== lastFloor) {
        lastFloor = laid;
        spots.forEach((s, i) => { const t = clamp((laid * 1.5 - s.d * 1.0 - rnd(i + 4) * 0.12) / 0.3), k = land(t); q.position.set(s.x, 0.002 + (1 - k) * (1.6 + rnd(i) * 1.8), s.z); q.rotation.set((1 - k) * (rnd(i + 1) - 0.5) * 4, s.r + (1 - k) * (rnd(i + 2) - 0.5) * 2.4, (1 - k) * (rnd(i + 3) - 0.5) * 3); q.scale.setScalar(t <= 0 ? 0 : Math.min(1, t * 5)); q.updateMatrix(); floor.setMatrixAt(i, q.matrix); });
        floor.instanceMatrix.needsUpdate = true;
      }
      slab.position.y = -0.105;
      walls.visible = up > 0.001; walls.position.y = -(1 - up) * (H + 0.25);
      chimney.visible = up > 0.001; chimney.position.y = -(1 - up) * (H + 0.25);
      if (set !== lastTile) {
        lastTile = set;
        tiles.forEach((s, i) => { const t = clamp((set * 1.32 - s.d) / 0.32), k = land(t), away = 1 - k; q.position.set(s.x + (s.r ? Math.sign(s.r) * away * 1.2 : (rnd(i) - 0.5) * away * 2.4), s.y + away * (rnd(i + 5) - 0.2) * 1.2, s.z + (s.r ? 0 : away * (1.4 + rnd(i + 8) * 2))); q.rotation.set((rnd(i + 11) - 0.5) * 0.035 + away * (rnd(i + 2) - 0.5) * 5, s.r + (rnd(i + 12) - 0.5) * 0.035 + away * (rnd(i + 3) - 0.5) * 5, (rnd(i + 13) - 0.5) * 0.012); q.scale.setScalar(t <= 0 ? 0 : Math.min(1, t * 4)); q.updateMatrix(); tiled.setMatrixAt(i, q.matrix); });
        tiled.instanceMatrix.needsUpdate = true;
      }
      for (const t of things) {
        const k = clamp((furnished - t.at) / 0.2);
        t.o.visible = k > 0;
        // Things fall, squash a little and settle.
        const fall = 1 - Math.pow(Math.min(1, k / 0.72), 2), sit = k > 0.72 ? Math.sin(((k - 0.72) / 0.28) * Math.PI) : 0;
        t.o.position.y = t.y + fall * t.drop;
        t.o.scale.set(1 + sit * 0.02, 1 - sit * 0.05, 1 + sit * 0.02);
      }
      shade.emissiveIntensity = smooth(0.35, 0.6, evening) * 2.6;
      const f = fire.material as THREE.ShaderMaterial; f.uniforms.uTime.value = time; f.uniforms.uOn.value = smooth(0.2, 0.7, evening); fire.visible = evening > 0.2;
    },
    dispose() { surfaces.dispose(); extra.forEach((t) => t.dispose()); },
  };
}

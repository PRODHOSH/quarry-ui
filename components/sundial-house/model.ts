import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { createGrass, createTrees, type TreeSpot } from "@/lib/cinema/foliage";
import { boxUV, createSurfaces, RECIPES, solid } from "@/lib/cinema/surfaces";

export const W = 8.4; // east to west
export const D = 5.2; // front to back
export const H = 1.16; // one floor, about three metres
export const FLOORS = 5;
const T = 0.16; // wall thickness
const OPEN = 2; // the floor you can look into

const random = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
type Hole = [x: number, y: number, w: number, h: number];

/** A wall with windows cut out of it, standing from 0 to `len` along x. */
function wall(len: number, high: number, holes: Hole[], thick = T) {
  const s = new THREE.Shape();
  s.moveTo(0, 0).lineTo(len, 0).lineTo(len, high).lineTo(0, high).lineTo(0, 0);
  for (const [x, y, w, h] of holes) s.holes.push(new THREE.Path().moveTo(x, y).lineTo(x, y + h).lineTo(x + w, y + h).lineTo(x + w, y).lineTo(x, y) as THREE.Path);
  return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);

/** Collects shapes by material, then turns each material into one mesh. */
function kit(materials: Record<string, [THREE.Material, number]>) {
  const lists: Record<string, THREE.BufferGeometry[]> = {};
  return {
    add(name: string, ...g: THREE.BufferGeometry[]) { (lists[name] ??= []).push(...g); },
    build() {
      const group = new THREE.Group();
      for (const [name, list] of Object.entries(lists)) {
        const [m, size] = materials[name];
        const mesh = new THREE.Mesh(boxUV(mergeGeometries(list.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute("uv"); return q; }))!, size), m);
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      }
      return group;
    },
  };
}

type Pane = { at: THREE.Vector3; turn: number; w: number; h: number; low: number };

/** Rooms behind the windows. Each pane works out, per pixel, where your eye would land in a real room behind it. */
function rooms(panes: Pane[], hour: THREE.IUniform, rand: () => number) {
  const g = new THREE.PlaneGeometry(1, 1);
  const size = new Float32Array(panes.length * 3), dice = new Float32Array(panes.length * 3);
  const m = new THREE.ShaderMaterial({
    uniforms: { uHour: hour, uDay: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `attribute vec3 aSize, aDice; varying vec3 vP, vE, vS, vR; void main() { mat4 m = modelMatrix * instanceMatrix; vP = vec3(position.xy * aSize.xy, 0.); vE = (inverse(m) * vec4(cameraPosition, 1.)).xyz; vS = aSize; vR = aDice; gl_Position = projectionMatrix * viewMatrix * m * vec4(vP, 1.); }`,
    fragmentShader: `varying vec3 vP, vE, vS, vR; uniform float uHour; uniform vec3 uDay;
      void main() {
        vec3 d = normalize(vP - vE); vec2 lo = vec2(-.72 - vR.x * .2, -vS.y * .5 - vS.z), hi = vec2(.72 + vR.y * .2, 1.06 - vS.y * .5 - vS.z); float deep = 1.5;
        vec3 t = vec3((d.x > 0. ? hi.x - vP.x : lo.x - vP.x) / d.x, (d.y > 0. ? hi.y - vP.y : lo.y - vP.y) / d.y, -deep / min(d.z, -.001));
        float k = min(t.x, min(t.y, t.z)); vec3 q = vP + d * k;
        vec3 paint = mix(vec3(.62, .55, .45), mix(vec3(.4, .46, .42), vec3(.6, .36, .27), step(.6, vR.y)), step(.45, vR.x)); vec3 c = paint;
        if (k == t.y) c = d.y > 0. ? vec3(.68, .65, .6) : vec3(.33, .2, .1) * (.8 + .3 * step(.5, fract(q.x * 9.)));
        if (k == t.z) { vec2 f = vec2(q.x, q.y - lo.y); float x0 = (vR.z - .5) * .6; float art = step(abs(f.x - x0), .17) * step(abs(f.y - .68), .13); c = mix(c, mix(vec3(.12, .14, .16), vec3(.7, .5, .25), vR.x), art); float shelf = step(abs(f.x + x0 * .9), .42) * step(f.y, .3 + vR.y * .16); c = mix(c, vec3(.16, .1, .07) * (.7 + .6 * vR.z), shelf); }
        float dark = 1. - vR.z * .9; float turn = 18.7 + vR.x * 2.1; float lamp = smoothstep(turn, turn + .12, uHour) * step(.24, vR.y);
        vec3 bulb = vec3((vR.z - .5) * 1., lo.y + .62, -.95); float l = length(q - bulb);
        vec3 light = uDay * .34 * exp(q.z * 1.5) + lamp * vec3(1., .56, .24) * (.16 + .34 / (.12 + l * l)) * 1.5;
        c *= light; c += lamp * vec3(1., .66, .32) * smoothstep(.075, .05, length((vP + d * ((bulb.z - vP.z) / min(d.z, -.001)) - bulb).xy)) * 6.;
        // Linen curtains, drawn back by a different amount in every room.
        float open = .32 + vR.x * .2, cx = abs(vP.x / vS.x); if (vR.y > .3 && cx > open) { float fold = .72 + .28 * sin(vP.x * 130. + sin(vP.y * 5.) * .8); c = vec3(.8, .74, .64) * fold * (uDay * .3 + lamp * vec3(1., .6, .3) * .75 * exp(-abs(vP.y) * .8)); }
        gl_FragColor = vec4(c, 1.); }`,
  });
  const mesh = new THREE.InstancedMesh(g, m, panes.length);
  const o = new THREE.Object3D();
  panes.forEach((p, i) => { o.position.copy(p.at); o.rotation.y = p.turn; o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); size.set([p.w, p.h, p.low], i * 3); dice.set([rand(), rand(), rand()], i * 3); });
  g.setAttribute("aSize", new THREE.InstancedBufferAttribute(size, 3));
  g.setAttribute("aDice", new THREE.InstancedBufferAttribute(dice, 3));
  mesh.frustumCulled = false;
  return mesh;
}

/** Glass only reflects. Straight on you look through it, at an angle it turns into a mirror. */
function glass(panes: Pane[]) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.035, transparent: true, depthWrite: false, envMapIntensity: 1.1 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a = mix(.13, .96, pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.2));\n#include <opaque_fragment>"); };
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, panes.length);
  const o = new THREE.Object3D();
  panes.forEach((p, i) => { o.position.copy(p.at).add(new THREE.Vector3(Math.sin(p.turn), 0, Math.cos(p.turn)).multiplyScalar(0.012)); o.rotation.y = p.turn; o.scale.set(p.w, p.h, 1); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
  mesh.frustumCulled = false;
  return mesh;
}

/** The house, its garden and its street. */
export function createModel(renderer: THREE.WebGLRenderer, small: boolean, time: THREE.IUniform, hour: THREE.IUniform) {
  const rand = random(4021);
  const root = new THREE.Group();
  const make = createSurfaces(renderer, small);
  const brick = make.make(RECIPES.brick), stone = make.make(RECIPES.concrete), setts = make.make(RECIPES.setts), road = make.make(RECIPES.asphalt), planks = make.make(RECIPES.planks), soil = make.make(RECIPES.soil), plaster = make.make({ ...RECIPES.plaster, size: 512 });
  const metal = (color: number, rough = 0.42) => new THREE.MeshStandardMaterial({ color, metalness: 0.85, roughness: rough });
  const cloth = (color: number) => solid(plaster, { color, weather: 0 });
  const mats: Record<string, [THREE.Material, number]> = {
    brick: [solid(brick, { weather: 0.26 }), 1], pale: [solid(brick, { weather: 0.3, color: 0xb9a79a }), 1], stone: [solid(stone, { color: 0xe9dfcd, weather: 0.24 }), 1.5], plaster: [solid(plaster, { weather: 0.06 }), 1.2],
    bronze: [metal(0x3a2f27), 1], zinc: [metal(0x767c7c, 0.5), 1], oak: [solid(planks, { weather: 0.08 }), 1.1], cedar: [solid(planks, { color: 0xc99a74, weather: 0.2 }), 1.3],
    linen: [cloth(0xd8cdb9), 0.5], rust: [cloth(0x9c4326), 0.5], green: [cloth(0x55634a), 0.5], dark: [cloth(0x2f2b28), 0.5],
    setts: [solid(setts, { weather: 0.3 }), 1.15], road: [solid(road, { weather: 0.35, envMapIntensity: 1.2 }), 1.6], soil: [solid(soil, { weather: 0.4 }), 2.2], line: [new THREE.MeshStandardMaterial({ color: 0xcfc8b8, roughness: 0.8 }), 1],
  };

  // Ground: garden, paving, kerb and street.
  const land = kit(mats);
  land.add("soil", new THREE.PlaneGeometry(150, 80).rotateX(-Math.PI / 2).translate(0, -0.09, -35));
  land.add("setts", box(W + 1.9, 0.08, D + 1.7, 0, -0.08, 0), box(2.6, 0.08, 3.2, 0.1, -0.082, D / 2 + 1.9), box(90, 0.08, 1.5, 0, -0.084, 5.75));
  for (let i = 0; i < 60; i++) land.add("stone", box(0.985, 0.13, 0.11, -29.5 + i, -0.17, 6.55), box(0.985, 0.13, 0.11, -29.5 + i, -0.17, 10.15));
  land.add("road", box(90, 0.05, 3.5, 0, -0.21, 8.35));
  land.add("setts", box(110, 0.08, 50, 0, -0.084, 35.2));
  for (let i = 0; i < 16; i++) land.add("line", box(0.9, 0.004, 0.05, -16 + i * 2.1, -0.159, 8.35));
  // Low garden walls along the pavement.
  for (const s of [-1, 1]) { land.add("brick", box(5.6, 0.34, 0.16, s * 4.4, -0.08, 4.85)); land.add("stone", box(5.7, 0.05, 0.22, s * 4.4, 0.26, 4.85)); }
  // Street lamps.
  const lamps: THREE.Vector3[] = [new THREE.Vector3(-4.2, 1.72, 6.0), new THREE.Vector3(4.6, 1.72, 6.0)];
  for (const l of lamps) land.add("bronze", new THREE.CylinderGeometry(0.022, 0.035, 1.8, 10).translate(l.x, 0.82, l.z), box(0.16, 0.035, 0.16, l.x, 1.78, l.z), box(0.13, 0.02, 0.13, l.x, 1.6, l.z));
  root.add(land.build());
  const bulbs = lamps.map((l) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.15, 12), new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffb055, emissiveIntensity: 0 })); m.position.copy(l).y -= 0.02; root.add(m); return m; });

  // The rest of the street, far enough to be soft.
  const town = kit(mats);
  const far: Pane[] = [];
  const blocks: [number, number, number, number, number][] = [[-16.5, -2.5, 6, 6, 4], [-23.5, -1.5, 6.5, 6, 5], [14.6, -1.2, 6.6, 6, 4], [21.8, -1, 6, 6, 6], [-9, -13, 8, 5, 4], [1, -14.5, 9, 5, 5], [11, -13.5, 8, 5, 4], [22, -13, 9, 6, 6], [-20, -14, 9, 6, 5]];
  for (const [x, z, w, d, n] of blocks) {
    const h = n * H * 0.98;
    town.add(rand() > 0.45 ? "pale" : "stone", box(w, h, d, x, -0.05, z));
    town.add("stone", box(w + 0.16, 0.12, d + 0.16, x, h - 0.05, z));
    town.add("zinc", box(w * 0.3, 0.5, d * 0.3, x + 0.6, h, z));
    for (let f = 0; f < n; f++) for (let i = 0; i < Math.floor(w); i++) {
      const cx = x - w / 2 + 0.5 + (i * w) / Math.floor(w), cy = f * H * 0.98 + 0.58;
      far.push({ at: new THREE.Vector3(cx, cy, z + d / 2 + 0.01), turn: 0, w: 0.46, h: 0.7, low: 0.2 });
      town.add("stone", box(0.54, 0.05, 0.06, cx, cy - 0.41, z + d / 2 + 0.02));
    }
    for (const s of [-1, 1]) for (let f = 0; f < n; f++) for (let i = 0; i < 4; i++) far.push({ at: new THREE.Vector3(x + s * (w / 2 + 0.01), f * H * 0.98 + 0.58, z - d / 2 + 0.8 + i * 1.3), turn: (s * Math.PI) / 2, w: 0.46, h: 0.7, low: 0.2 });
  }
  root.add(town.build(), rooms(far, hour, rand), glass(far));

  // The house, floor by floor. Each floor is its own group, so it can lift off.
  const all: THREE.InstancedMesh[] = [];
  const floors = Array.from({ length: FLOORS }, (_, f) => {
    const g = new THREE.Group(), k = kit(mats);
    const top = f === FLOORS - 1, back = top ? D - 1.1 : D, z0 = -D / 2, z1 = z0 + back, mid = (z0 + z1) / 2, tall = H - 0.09;
    const skin = f === 0 ? "stone" : "brick";
    const n = 7, front: Hole[] = [];
    for (let i = 0; i < n; i++) {
      const wide = i % 3 === 1, w = wide ? 0.9 : 0.6, cx = ((i + 0.5) * W) / n;
      front.push(f === 0 && i === 3 ? [cx - 0.42, 0.001, 0.84, 0.94] : [cx - w / 2, wide ? 0.04 : 0.24, w, wide ? 0.92 : 0.72]);
    }
    const side: Hole[] = [[0.6, 0.24, 0.7, 0.72], [2.0, 0.04, 1.0, 0.92], [back - 1.4, 0.24, 0.7, 0.72]];
    const rear = front.filter((_, i) => i % 2 === 0);
    const put = (geo: THREE.BufferGeometry, x: number, z: number, turn = 0) => { if (turn) geo.rotateY(turn); return geo.translate(x, 0, z); };
    k.add(skin, put(wall(W, tall, front), -W / 2, z1 - T), put(wall(W, tall, rear), -W / 2, z0), put(wall(back - 2 * T, tall, side), W / 2 - T, z1 - T, Math.PI / 2), put(wall(back - 2 * T, tall, side), -W / 2, z1 - T, Math.PI / 2));
    k.add("stone", box(W + 0.1, 0.1, back + 0.1, 0, -0.09, mid));

    const panes: Pane[] = [];
    /** Bronze frame, middle bar, stone sill and a hood of upright bricks for one opening. */
    const window = ([x, y, w, h]: Hole, place: (a: number, out: number) => [number, number], turn: number, door = false) => {
      const cx = x + w / 2, bar = (bw: number, bh: number, bx: number, by: number, depth = 0.045) => { const q = new THREE.BoxGeometry(bw, bh, depth).rotateY(turn), [px, pz] = place(bx, -0.085); k.add("bronze", q.translate(px, by + bh / 2, pz)); };
      bar(0.03, h, x + 0.015, y); bar(0.03, h, x + w - 0.015, y); bar(w, 0.03, cx, y + h - 0.03); bar(w, 0.04, cx, y);
      bar(0.022, h, w > 0.75 ? cx : x + w * 0.36, y); if (!door && w <= 0.75) bar(w * 0.64, 0.02, x + w * 0.68, y + h * 0.7);
      const [gx, gz] = place(cx, -0.1);
      panes.push({ at: new THREE.Vector3(gx, y + h / 2, gz), turn, w, h, low: y });
      const [sx, sz] = place(cx, 0.02);
      if (y > 0.1) k.add("stone", new THREE.BoxGeometry(w + 0.1, 0.045, 0.13).rotateY(turn).translate(sx, y - 0.022, sz));
      const [hx, hz] = place(cx, 0.004);
      if (f) k.add("stone", new THREE.BoxGeometry(w + 0.12, 0.075, 0.03).rotateY(turn).translate(hx, y + h + 0.04, hz));
    };
    front.forEach((h, i) => window(h, (a, o) => [-W / 2 + a, z1 + o], 0, f === 0 && i === 3));
    rear.forEach((h) => window(h, (a, o) => [-W / 2 + a, z0 - o], Math.PI));
    side.forEach((h) => { window(h, (a, o) => [W / 2 + o, z1 - T - a], Math.PI / 2); window(h, (a, o) => [-W / 2 - o, z1 - T - a], -Math.PI / 2); });

    // Balconies: concrete slab, thin steel, a wooden rail to lean on.
    if (f > 0 && !top) for (const i of f % 2 ? [1, 4] : f === OPEN ? [4] : [1, 4]) {
      const cx = -W / 2 + ((i + 0.5) * W) / n, w = 1.42, d = 0.62;
      k.add("stone", box(w, 0.07, d, cx, -0.07, z1 + d / 2));
      for (let b = 0; b <= 17; b++) k.add("bronze", box(0.012, 0.4, 0.012, cx - w / 2 + 0.02 + (b * (w - 0.04)) / 17, 0, z1 + d - 0.02));
      for (const s of [-1, 1]) for (let b = 1; b < 7; b++) k.add("bronze", box(0.012, 0.4, 0.012, cx + s * (w / 2 - 0.02), 0, z1 + (b * d) / 7));
      k.add("cedar", box(w + 0.02, 0.03, 0.055, cx, 0.4, z1 + d - 0.02), ...[-1, 1].map((s) => box(0.055, 0.03, d, cx + s * (w / 2 - 0.02), 0.4, z1 + d / 2)));
      k.add("cedar", box(0.34, 0.14, 0.16, cx + (i === 1 ? -0.45 : 0.45), 0, z1 + d - 0.14));
    }
    if (f === 0) {
      k.add("bronze", box(1.6, 0.05, 0.72, 0, 1.0, z1 + 0.34));
      k.add("stone", box(1.5, 0.06, 0.5, 0, -0.03, z1 + 0.3));
      for (const x of [-W / 2 + 0.12, W / 2 - 0.12]) k.add("zinc", new THREE.CylinderGeometry(0.03, 0.03, H * 4, 10).translate(x, H * 2, z1 + 0.05));
    }

    if (f === OPEN) {
      const p = (len: number, holes: Hole[], x: number, z: number, turn = 0) => k.add("plaster", put(wall(len, H - 0.1, holes, 0.07), x, z, turn));
      p(back - 2 * T, [[1.7, 0.001, 0.55, 0.86]], -1.55, z1 - T, Math.PI / 2); p(back - 2 * T, [[2.6, 0.001, 0.55, 0.86]], 1.75, z1 - T, Math.PI / 2);
      p(3.2, [[0.3, 0.001, 0.55, 0.86], [2.2, 0.001, 0.55, 0.86]], -1.5, -0.55); p(2.4, [[1.5, 0.001, 0.55, 0.86]], 1.8, -0.35); p(2.55, [[0.6, 0.001, 0.55, 0.86]], -W / 2 + T, -0.1);
      k.add("oak", box(W - 2 * T, 0.012, back - 2 * T, 0, 0, mid));
      // Living room.
      k.add("rust", box(1.35, 0.16, 0.56, -0.5, 0.05, 0.25), box(1.35, 0.26, 0.13, -0.5, 0.17, 0.03), box(0.13, 0.22, 0.56, -1.12, 0.1, 0.25), box(0.13, 0.22, 0.56, 0.12, 0.1, 0.25));
      k.add("linen", box(0.6, 0.07, 0.44, -0.8, 0.21, 0.29), box(0.6, 0.07, 0.44, -0.19, 0.21, 0.29), box(1.75, 0.018, 1.25, -0.35, 0.012, 0.95), box(0.24, 0.2, 0.08, -0.9, 0.27, 0.13));
      k.add("green", box(0.5, 0.18, 0.5, 0.78, 0.06, 1.1), box(0.1, 0.3, 0.5, 1.05, 0.1, 1.1));
      k.add("cedar", new THREE.CylinderGeometry(0.27, 0.27, 0.04, 28).translate(-0.45, 0.17, 1.0), new THREE.CylinderGeometry(0.05, 0.12, 0.15, 16).translate(-0.45, 0.08, 1.0), box(1.5, 0.045, 0.62, 0.35, 0.3, -1.25), box(0.05, 0.3, 0.5, -0.3, 0, -1.25), box(0.05, 0.3, 0.5, 1.0, 0, -1.25));
      for (const o of [-0.45, 0, 0.45]) for (const z of [-0.8, -1.7]) k.add("dark", box(0.2, 0.025, 0.2, 0.35 + o, 0.17, z), box(0.2, 0.22, 0.02, 0.35 + o, 0.19, z + (z > -1 ? 0.1 : -0.1)), ...[-0.08, 0.08].flatMap((a) => [-0.08, 0.08].map((b) => box(0.016, 0.17, 0.016, 0.35 + o + a, 0, z + b))));
      // Beds, kitchen, wardrobes.
      for (const [x, z] of [[3.0, 1.2], [-3.1, 1.35]]) { k.add("cedar", box(1.06, 0.12, 1.36, x, 0.02, z), box(1.06, 0.42, 0.05, x, 0, z - 0.68)); k.add("linen", box(1.0, 0.13, 1.28, x, 0.13, z), box(0.4, 0.07, 0.24, x - 0.24, 0.26, z - 0.46), box(0.4, 0.07, 0.24, x + 0.24, 0.26, z - 0.46)); k.add(x > 0 ? "green" : "rust", box(1.04, 0.04, 0.66, x, 0.25, z + 0.3)); }
      k.add("green", box(1.7, 0.4, 0.34, 0.1, 0, -2.2), box(0.36, 0.86, 0.34, 1.35, 0, -2.2), box(0.34, 0.86, 1.7, -3.85, 0, -1.4)); k.add("stone", box(1.74, 0.03, 0.37, 0.1, 0.4, -2.19));
      k.add("linen", box(0.9, 0.4, 0.34, 3.1, 0, -2.2)); k.add("stone", box(0.94, 0.03, 0.37, 3.1, 0.4, -2.19));
      g.add(glass(panes));
    } else {
      k.add("dark", box(W - 0.66, H - 0.12, back - 0.66, 0, 0, mid));
      const r = rooms(panes, hour, rand);
      all.push(r);
      g.add(r, glass(panes));
    }
    if (top) {
      k.add("stone", box(W + 0.14, 0.1, back + 0.14, 0, H - 0.09, mid));
      for (const [w, d, x, z] of [[W + 0.06, 0.13, 0, z0 + 0.03], [W + 0.06, 0.13, 0, z1 - 0.03], [0.13, back, W / 2 - 0.03, mid], [0.13, back, -W / 2 + 0.03, mid]]) { k.add("brick", box(w, 0.22, d, x, H, z)); k.add("stone", box(w + 0.06, 0.035, d + 0.05, x, H + 0.22, z)); }
      k.add("setts", box(W - 0.2, 0.02, back - 0.2, 0, H, mid));
      k.add("zinc", box(1.5, 0.78, 1.3, 2.3, H, -1.1), box(1.7, 0.06, 1.5, 2.3, H + 0.78, -1.1));
      // Pergola, table and planters.
      for (const x of [-3.2, -1.7, -0.2]) for (const z of [-1.9, 0.5]) k.add("cedar", box(0.07, 0.98, 0.07, x, H, z));
      for (const z of [-1.9, 0.5]) k.add("cedar", box(3.4, 0.1, 0.06, -1.7, H + 0.94, z));
      for (let i = 0; i < 13; i++) k.add("cedar", box(0.035, 0.09, 2.7, -3.26 + i * 0.26, H + 1.04, -0.7));
      k.add("cedar", box(2.1, 0.05, 0.6, -1.7, H + 0.3, -0.7), box(2.0, 0.04, 0.2, -1.7, H + 0.17, -0.2), box(2.0, 0.04, 0.2, -1.7, H + 0.17, -1.2), box(0.06, 0.3, 0.5, -2.5, H, -0.7), box(0.06, 0.3, 0.5, -0.9, H, -0.7));
      k.add("cedar", box(2.4, 0.26, 0.4, -1.7, H, 1.05), box(0.4, 0.26, 2.2, -3.75, H, -0.7), box(0.4, 0.26, 1.6, 0.6, H, 0.4));
      // The terrace the last floor steps back from.
      for (let b = 0; b <= 70; b++) k.add("bronze", box(0.012, 0.36, 0.012, -W / 2 + 0.06 + (b * (W - 0.12)) / 70, 0, D / 2 - 0.05));
      k.add("cedar", box(W, 0.03, 0.055, 0, 0.36, D / 2 - 0.05), box(W - 0.1, 0.015, 1.05, 0, 0, D / 2 - 0.55), box(1.2, 0.22, 0.26, -2.6, 0, D / 2 - 0.28), box(1.2, 0.22, 0.26, 2.2, 0, D / 2 - 0.28));
      const pots: TreeSpot[] = [];
      for (let i = 0; i < 6; i++) pots.push({ x: -2.7 + i * 0.4, y: H - 0.02, z: 1.05, size: 0.5 + rand() * 0.2 });
      for (let i = 0; i < 5; i++) pots.push({ x: -3.75, y: H - 0.02, z: -1.6 + i * 0.45, size: 0.55 + rand() * 0.25 });
      for (let i = 0; i < 4; i++) pots.push({ x: 0.6, y: H - 0.02, z: -0.2 + i * 0.4, size: 0.5 + rand() * 0.2 });
      for (const x of [-3, -2.6, -2.2, 1.8, 2.2, 2.6]) pots.push({ x, y: 0.02, z: D / 2 - 0.28, size: 0.4 + rand() * 0.14 });
      g.add(createTrees(pots, { cards: small ? 90 : 170, seed: 31, time, color: 0x8a9a5a }));
    }
    g.add(k.build());
    root.add(g);
    return g;
  });

  // Garden.
  const clear = (x: number, z: number, m: number) => (Math.abs(x) < W / 2 + 0.95 + m && Math.abs(z) < D / 2 + 0.85 + m) || (Math.abs(x - 0.1) < 1.3 + m && z > 0 && z < 5.2) || z > 4.75 - m;
  const trees: TreeSpot[] = [];
  let guard = 0;
  while (trees.length < 17 && guard++ < 900) {
    const x = (rand() - 0.5) * 24, z = -9 + rand() * 13.4;
    if (clear(x, z, 0.55) || (x < -5 && x > -12 && z > -4.5) || trees.some((t) => Math.hypot(t.x - x, t.z - z) < 2.1)) continue;
    if (z > 0.5 && Math.abs(x) < 9) continue;
    trees.push({ x, y: -0.09, z, size: 2.5 + rand() * 1.7 });
  }
  for (const x of [-13.6, -18, 11.6, 16.5]) trees.push({ x, y: -0.08, z: 6.0, size: 2.7 + rand() * 0.5 });
  root.add(createTrees(trees, { cards: small ? 520 : 1300, seed: 9, time }));
  const shrubs: TreeSpot[] = [];
  for (let i = 0; i < (small ? 26 : 46); i++) { const s = i % 2 ? 1 : -1; shrubs.push({ x: s * (1.9 + rand() * 5), y: -0.42, z: 4.2 + rand() * 0.4, size: 0.75 + rand() * 0.4 }); }
  root.add(createTrees(shrubs, { cards: small ? 90 : 190, seed: 17, time, color: 0x7c8f52 }));
  root.add(createGrass(small ? 9000 : 42000, [25, 14], (x, z) => !clear(x, z - 0.4, 0.05) && z > -7 + Math.abs(x) * 0.1, { time, y: -0.09, height: 0.12 }));

  return {
    root, floors, bulbs, lamps, windows: all,
    /** Lifts everything above the open floor, one after the other. */
    open(t: number) {
      floors.forEach((g, i) => {
        const up = i <= OPEN ? 0 : THREE.MathUtils.clamp(t * 1.35 - (FLOORS - 1 - i) * 0.35, 0, 1);
        const s = up * up * (3 - 2 * up);
        g.position.y = i * H + s * (4.4 + (i - 3) * 1.1);
      });
    },
    dispose: make.dispose,
  };
}

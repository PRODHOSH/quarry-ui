import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Size of the metal block: PX and PY to each side, PH high. */
export const PX = 2.0, PY = 1.42, PH = 0.62;
/** Radius of the heavy cutter and the distance between its lanes. */
const R = 0.21, STEP = 0.33, LEVELS = [0.74, 0.42, 0], ALLOW = 0.022;
const LANES = Math.ceil((PY * 2) / STEP), RUN = PX * 2 + R * 4;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const BORES = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + Math.PI / 2; return [Math.cos(a) * 1.08, Math.sin(a) * 1.08] as const; });

/** The finished part as heights from 0 (cut right through) to 1 (top of the block). */
export function target(x: number, y: number) {
  const r = Math.hypot(x, y), c = 0.026;
  const step = (d: number) => ease(c, -c, d); // 1 inside, with a small chamfer
  let h = 0;
  // Four ears with an arm each.
  const ax = Math.abs(x), ay = Math.abs(y), ex = 1.58, ey = 1.02;
  const t = clamp((ax * ex + ay * ey) / (ex * ex + ey * ey)), arm = Math.hypot(ax - ex * t, ay - ey * t) - 0.2, ear = Math.hypot(ax - ex, ay - ey) - 0.31;
  h = Math.max(h, step(Math.min(arm, ear)) * 0.42);
  h = Math.min(h, 1 - step(ear + 0.1) * 0.72 + (1 - step(ear + 0.1)) * 0) || 0;
  if (ear + 0.1 < 0) h = Math.min(h, 0.3);
  // The ring that carries the nine bores.
  h = Math.max(h, step(r - 1.25) * 0.72);
  // Nine pockets between the hub and the ring, with thin walls left standing.
  const a = Math.atan2(y, x) - Math.PI / 2, seg = (Math.PI * 2) / 9, q = Math.abs(((((a + seg / 2) % seg) + seg) % seg) - seg / 2);
  const wall = Math.min(0.92 - r, r - 0.5, (seg / 2 - q) * r - 0.045), pocket = ease(-c, c, wall - 0.012);
  h = Math.min(h, 1 - pocket * 0.86) ;
  // The hub: a raised collar with a stepped hole.
  h = Math.max(h, step(r - 0.45) * 1);
  h = Math.min(h, 1 - step(r - 0.335) * 0.28);
  h *= 1 - step(r - 0.25);
  for (const [bx, by] of BORES) { const d = Math.hypot(x - bx, y - by); h = Math.min(h, 1 - step(d - 0.118) * 0.36); h *= 1 - step(d - 0.082); }
  h *= 1 - step(Math.hypot(ax - ex, ay - ey) - 0.105);
  return clamp(h);
}

export function createTarget(w = 1024) {
  const h = Math.round((w * PY) / PX), data = new Uint16Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) data[j * w + i] = THREE.DataUtils.toHalfFloat(target(((i + 0.5) / w - 0.5) * PX * 2, ((j + 0.5) / h - 0.5) * PY * 2));
  const t = new THREE.DataTexture(data, w, h, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Where the cutter is at `t` from 0 to 1, and how deep. It drives over the block in lanes, back and forth, three times. */
export function roughPath(t: number, out: THREE.Vector3) {
  const total = LEVELS.length * LANES, f = clamp(t, 0, 0.99999) * total, lane = Math.floor(f), level = Math.floor(lane / LANES), n = lane % LANES, u = f - lane;
  const x = (n % 2 ? 1 - u : u) * RUN - RUN / 2, y = -PY + STEP * (n + 0.5);
  let top = LEVELS[level];
  for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI * 2, k = i === 8 ? 0 : R * 0.92, px = x + Math.cos(a) * k, py = y + Math.sin(a) * k; if (Math.abs(px) < PX && Math.abs(py) < PY) top = Math.max(top, target(px, py)); }
  return out.set(x, top, y);
}

/** Shared by the visible material and its shadow, so both always show the same amount of metal. */
const CUT = /* glsl */ `
  uniform sampler2D tTarget; uniform float uRough, uFine;
  const vec2 SIZE = vec2(${(PX * 2).toFixed(3)}, ${(PY * 2).toFixed(3)});
  float goal(vec2 p) { return texture2D(tTarget, p / SIZE + .5).r; }
  float taken(vec2 p, float level) { float n = clamp(floor((p.y + ${PY.toFixed(3)}) / ${STEP.toFixed(3)}), 0., ${(LANES - 1).toFixed(1)}); float dy = p.y + ${PY.toFixed(3)} - ${STEP.toFixed(3)} * (n + .5); float lead = sqrt(max(${(R * R).toFixed(5)} - dy * dy, 0.));
    float even = mod(n, 2.) < .5 ? 1. : -1.; float u = ((p.x * even - lead) + ${(RUN / 2).toFixed(3)}) / ${RUN.toFixed(3)}; return step((level * ${LANES.toFixed(1)} + n + u) / ${(LEVELS.length * LANES).toFixed(1)}, uRough); }
  float fineness(vec2 p) { return smoothstep(0., .012, uFine * 1.06 - length(p / vec2(${PX.toFixed(3)}, ${PY.toFixed(3)})) * .72 - .01); }
  float metal(vec2 p) {
    if (abs(p.x) > SIZE.x * .5 - .004 || abs(p.y) > SIZE.y * .5 - .004) return 0.;
    float g = goal(p), h = 1., rest = max(g, min(max(goal(p + vec2(.03, 0.)), goal(p - vec2(.03, 0.))), 1.)); rest = max(rest, max(goal(p + vec2(0., .03)), goal(p - vec2(0., .03))));
    ${LEVELS.map((l, i) => `if (taken(p, ${i}.) > .5) h = max(${l.toFixed(2)}, min(rest + ${ALLOW} * step(.01, rest), 1.));`).join("\n    ")}
    return mix(h, min(h, g), fineness(p)); }`;

export function createPart(tex: THREE.DataTexture, detail: number, finished = false) {
  const geometry = new THREE.PlaneGeometry(PX * 2, PY * 2, detail, Math.round((detail * PY) / PX)).rotateX(-Math.PI / 2);
  const uniforms = { tTarget: { value: tex }, uRough: { value: finished ? 1 : 0 }, uFine: { value: finished ? 1 : 0 }, uFree: { value: finished ? 1 : 0 }, uPhase: { value: 0 } };
  const material = new THREE.MeshPhysicalMaterial({ color: 0xd3d6d8, metalness: 1, roughness: 0.3, side: THREE.DoubleSide });
  const lift = `vec2 cp = vec2(position.x, -position.z); float hh = metal(cp); vec3 transformed = vec3(position.x, hh * ${PH.toFixed(3)}, position.z);`;
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${CUT}\nvarying vec2 vCut; varying float vHigh;`).replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0., 1., 0.);").replace("#include <begin_vertex>", `${lift} vCut = cp; vHigh = hh;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${CUT}\nvarying vec2 vCut; varying float vHigh; uniform float uFree; uniform mat3 normalMatrix;\nfloat fuzz(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }`)
      .replace("#include <clipping_planes_fragment>", "if (goal(vCut) < .012 && (uFree > .5 || fineness(vCut) > .6)) discard;")
      .replace("#include <normal_fragment_begin>", `float faceDirection = 1.; float e = .006, now = metal(vCut); float fine = fineness(vCut);
        vec2 slope = vec2(metal(vCut + vec2(e, 0.)) - metal(vCut - vec2(e, 0.)), metal(vCut + vec2(0., e)) - metal(vCut - vec2(0., e))) * ${PH.toFixed(3)} / (2. * e);
        // Marks of the cutter: arcs from the heavy passes, then very fine rings from the last one. The raw block keeps its saw lines.
        float raw = step(.985, now) * (1. - step(.001, uRough) * taken(vCut, 0.)); float n = floor((vCut.y + ${PY.toFixed(3)}) / ${STEP.toFixed(3)}), way = mod(n, 2.) < .5 ? 1. : -1.; float dy = vCut.y + ${PY.toFixed(3)} - ${STEP.toFixed(3)} * (n + .5);
        float lead = vCut.x * way - sqrt(max(${(R * R).toFixed(5)} - dy * dy, 0.)); float arcs = cos(lead * 210.); float rings = cos(length(vCut) * 420.);
        vec2 radial = normalize(vCut + 1e-4), swirl = normalize(vec2(way, dy / ${R.toFixed(3)} + 1e-4));
        vec2 mark = mix(swirl * arcs * .1, radial * rings * .035, fine); mark = mix(mark, vec2(sin(vCut.x * 160. + fuzz(vCut * 90.) * .8) * .07, 0.), raw);
        vec3 local = normalize(vec3(-slope.x + mark.x, 1., slope.y - mark.y)); vec3 normal = normalize(normalMatrix * local); if (!gl_FrontFacing) normal = -normalize(normalMatrix * vec3(0., 1., 0.)); vec3 nonPerturbedNormal = normal;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(mix(.36, .2, fineness(vCut)), .5, step(.985, metal(vCut)) * (1. - taken(vCut, 0.)));")
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat soot = 1. - .28 * smoothstep(.5, .0, vHigh) * step(.02, vHigh); diffuseColor.rgb *= mix(vec3(.94, .93, .9), vec3(1., 1.005, 1.02), fineness(vCut)) * soot;");
  };
  material.customProgramCacheKey = () => "cut";
  const depth = new THREE.MeshDepthMaterial();
  depth.side = THREE.DoubleSide;
  depth.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniforms); s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${CUT}`).replace("#include <begin_vertex>", lift); };
  return { geometry, material, depth, uniforms };
}

/** The same part as clean solid shapes. It takes over once the machine is done, so its edges stay crisp from any side. */
export function createFinished(segments = 64) {
  const parts: THREE.BufferGeometry[] = [], TAU = Math.PI * 2, b = 0.012;
  const solid = (s: THREE.Shape, from: number, to: number, x = 0, y = 0) => { const g = new THREE.ExtrudeGeometry(s, { depth: (to - from) * PH - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2, curveSegments: segments }); g.translate(x, y, from * PH + b); parts.push(g); };
  const disc = (r: number) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, TAU, false); return s; }, hole = (x: number, y: number, r: number) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, TAU, true); return h; };
  const tube = (r: number, inner: number) => { const s = disc(r); s.holes.push(hole(0, 0, inner)); return s; };
  const ring = tube(1.25, 0.44), web = tube(1.24, 0.25), low = tube(1.24, 0.25);
  for (const [x, y] of BORES) { ring.holes.push(hole(x, y, 0.118)); web.holes.push(hole(x, y, 0.082)); low.holes.push(hole(x, y, 0.082)); }
  for (let i = 0; i < 9; i++) {
    const mid = (i / 9) * TAU + Math.PI / 2, half = Math.PI / 9, inA = half - 0.057 / 0.512, outA = half - 0.057 / 0.908, p = new THREE.Path();
    p.absarc(0, 0, 0.908, mid - outA, mid + outA, false); p.absarc(0, 0, 0.512, mid + inA, mid - inA, true); p.closePath();
    ring.holes.push(p);
  }
  solid(low, 0, 0.14); solid(ring, 0.12, 0.72); solid(tube(0.45, 0.335), 0.1, 1); solid(tube(0.34, 0.25), 0, 0.72);
  // The floor of each stepped bore: small collars just below the top of the ring.
  for (const [x, y] of BORES) { const c = tube(0.12, 0.082); solid(c, 0.1, 0.64, x, y); }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const ex = sx * 1.58, ey = sy * 1.02, a = Math.atan2(ey, ex), arm = new THREE.Shape(), len = Math.hypot(ex, ey), at = (d: number, w: number) => new THREE.Vector2(Math.cos(a) * d - Math.sin(a) * w, Math.sin(a) * d + Math.cos(a) * w);
    arm.setFromPoints([at(1.2, -0.2), at(len - 0.24, -0.2), at(len - 0.24, 0.2), at(1.2, 0.2)]);
    solid(arm, 0, 0.42); solid(tube(0.31, 0.21), 0, 0.42, ex, ey); solid(tube(0.22, 0.105), 0, 0.3, ex, ey);
  }
  const g = mergeGeometries(parts)!; parts.forEach((p) => p.dispose());
  return g.rotateX(-Math.PI / 2);
}

/** A four-fluted end mill, twisted like the real thing, in its holder. The tip is at the origin. */
export function createCutter() {
  const root = new THREE.Group(), spin = new THREE.Group();
  const carbide = new THREE.MeshPhysicalMaterial({ color: 0x7b7f86, metalness: 1, roughness: 0.22 }), steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 1, roughness: 0.24 }), black = new THREE.MeshStandardMaterial({ color: 0x15171a, metalness: 0.7, roughness: 0.4 });
  const shape = new THREE.Shape();
  for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2, f = ((a / (Math.PI / 2)) % 1 + 1) % 1, r = f < 0.55 ? R * (0.94 + 0.06 * (f / 0.55)) : R * (0.62 + 0.38 * Math.pow(Math.abs(f - 0.8) / 0.25, 2)); shape[i ? "lineTo" : "moveTo"](Math.cos(a) * Math.min(r, R), Math.sin(a) * Math.min(r, R)); }
  const g = new THREE.ExtrudeGeometry(shape, { depth: 1.15, bevelEnabled: false, steps: 40, curveSegments: 1 }), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const a = p.getZ(i) * 2.9, x = p.getX(i), y = p.getY(i); p.setXY(i, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)); }
  g.rotateX(-Math.PI / 2); g.computeVertexNormals();
  spin.add(new THREE.Mesh(g, carbide));
  const turned = (pts: number[][], m: THREE.Material) => spin.add(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 64), m));
  turned([[R * 0.99, 1.14], [R * 0.99, 1.7], [0, 1.7]], carbide);
  turned([[0.24, 1.42], [0.4, 1.46], [0.42, 1.5], [0.42, 1.86], [0.4, 1.9], [0.5, 1.98], [0.52, 2.02], [0.52, 2.5]], steel);
  turned([[0.52, 2.5], [0.72, 2.5], [0.75, 2.54], [0.75, 2.66], [0.68, 2.7], [0.68, 2.78], [0.75, 2.82], [0.75, 2.94], [0.72, 2.98], [0.6, 3]], steel);
  turned([[0.86, 3.02], [1.02, 3.02], [1.06, 3.08], [1.06, 6.5]], black);
  spin.children.forEach((c) => { c.castShadow = c.receiveShadow = true; });
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 6), black); b.position.set(Math.cos((i / 6) * 6.283) * 0.42, 1.7, Math.sin((i / 6) * 6.283) * 0.42); b.rotation.set(0, 0, Math.PI / 2); b.rotation.y = -(i / 6) * 6.283; spin.add(b); }
  root.add(spin);
  return { root, spin };
}

/** A touch probe: a thin rod with a ruby ball. */
export function createProbe() {
  const root = new THREE.Group(), ruby = new THREE.MeshPhysicalMaterial({ color: 0xc4001c, emissive: 0x5a0008, roughness: 0.05, clearcoat: 1 }), white = new THREE.MeshStandardMaterial({ color: 0xe9ecee, roughness: 0.35, metalness: 0.1 }), dark = new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.4 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.045, 32, 24), ruby), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.9, 20), white); rod.position.y = 0.48;
  const body = new THREE.Mesh(new THREE.LatheGeometry([[0.03, 0.9], [0.11, 0.96], [0.34, 1.2], [0.36, 1.26], [0.36, 1.9], [0.34, 1.94], [0.34, 5]].map(([x, y]) => new THREE.Vector2(x, y)), 56), white), band = new THREE.Mesh(new THREE.CylinderGeometry(0.366, 0.366, 0.12, 56), dark); band.position.y = 1.5;
  root.add(ball, rod, body, band);
  root.children.forEach((c) => { c.castShadow = c.receiveShadow = true; });
  return root;
}

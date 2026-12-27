import * as THREE from "three";
import { KINDS, SHEET, TALLEST } from "@/lib/flockdesk/data";

type Spots = readonly (readonly [number, number])[];
const f = (n: number) => n.toFixed(4);

/** Draws every message once. All slips share this one picture. */
export function drawMessages(font: string, renderer: THREE.WebGLRenderer) {
  const { cols, rows, w, h } = SHEET, c = document.createElement("canvas"); c.width = cols * w; c.height = rows * h;
  const g = c.getContext("2d")!;
  KINDS.forEach((k, r) => k.asks.forEach(([who, text], i) => {
    g.save(); g.translate(i * w, r * h);
    g.fillStyle = "#fffdf8"; g.fillRect(0, 0, w, h);
    g.fillStyle = k.color; g.fillRect(0, 0, w, 16);
    g.beginPath(); g.arc(66, 82, 30, 0, 7); g.fill();
    g.fillStyle = k.dark ? "#fff" : "#0d1b3d"; g.font = `700 32px ${font}`; g.textAlign = "center"; g.fillText(who[0], 66, 93);
    g.fillStyle = "#0d1b3d"; g.textAlign = "left"; g.font = `600 30px ${font}`; g.fillText(who, 112, 93);
    g.font = `700 46px ${font}`;
    let line = "", y = 178;
    for (const word of text.split(" ")) { if (g.measureText(`${line} ${word}`).width > w - 76 && line) { g.fillText(line, 38, y); line = word; y += 54; } else line = line ? `${line} ${word}` : word; }
    g.fillText(line, 38, y); g.restore();
  }));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

/** The answer that finishes a whole stack, one card per kind. */
export function drawAnswer(i: number, font: string, display: string) {
  const k = KINDS[i], c = document.createElement("canvas"); c.width = 900; c.height = 560; const g = c.getContext("2d")!;
  g.fillStyle = k.color; g.fillRect(0, 0, 900, 560); g.fillStyle = k.dark ? "#fff" : "#0d1b3d";
  const wrap = (text: string, x: number, y: number, wide: number, lead: number, most: number) => { let line = "", n = 0; for (const word of text.split(" ")) { if (g.measureText(`${line} ${word}`).width > wide && line) { g.fillText(line, x, y); line = word; y += lead; if (++n >= most) return y; } else line = line ? `${line} ${word}` : word; } g.fillText(line, x, y); return y + lead; };
  g.font = `400 80px ${display}`; const y = wrap(k.name, 52, 132, 800, 92, 2);
  g.font = `600 45px ${font}`; wrap(k.answer.replace(/\[|\]/g, ""), 56, y + 16, 790, 60, 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Name and count printed on the table in front of each stack. */
export function drawLabels(font: string, display: string, spots: Spots, across: number, deep: number) {
  const c = document.createElement("canvas"); c.width = across * 205; c.height = deep * 205; const g = c.getContext("2d")!, sx = 205, sy = 205;
  g.fillStyle = "#0d1b3d";
  KINDS.forEach((k, i) => { const x = (spots[i][0] - 1.04 + across / 2) * sx, y = (spots[i][1] + 0.88 + deep / 2) * sy; g.font = `400 56px ${display}`; g.fillText(k.count.toLocaleString("en"), x, y + 34); g.font = `600 31px ${font}`; g.fillText(k.name, x + 2, y + 76); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Every slip works out its own place on the graphics card: in the flock, in a ribbon, or on its stack. */
const MOVE = /* glsl */ `
  attribute vec4 aBall; attribute vec4 aSlip; // ball: place in the flock and a random number. slip: kind, height in the stack (0 to 1), picture, spin
  uniform float uTime, uSort, uLand, uPress; uniform vec4 uEye; uniform vec4 uSpot[6]; // x, z, height, unused
  vec3 flock(vec3 q, float n, float t) {
    float r = length(q), a = t * .22 * (1.35 - .6 * r) + n * .3; q.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * q.xz;
    float squeeze = 1. - .42 * sin(q.x * 3.2 - t * .8) * (1. - .3 * r);
    vec3 p = q * vec3(9.5, 3.1 * squeeze, 5.2 * squeeze);
    p.y += sin(p.x * .42 + t * .55) * 1.7 + sin(p.z * .5 - t * .4 + p.x * .2) * .8; p.x += sin(q.y * 4. + t * .5) * 1.2; p.z += sin(p.x * .35 - t * .45) * 1.8;
    p += .16 * vec3(sin(t * 1.7 + n * 40.), sin(t * 2.1 + n * 71.), sin(t * 1.4 + n * 97.));
    return p + vec3(sin(t * .16) * 1.4, 8.2 + sin(t * .21) * .5, 0.); }
  vec3 ribbon(float kind, float o, float n, float t) {
    float a = kind * 1.0472 + o * 4.2 - t * .32, r = 5.4 - o * 1.4 + sin(o * 9. + kind) * .25;
    return vec3(cos(a) * r, 4.4 + o * 6.4 + sin(a * 2. + t * .3) * .35, sin(a) * r * .82) + (vec3(fract(n * 17.3), fract(n * 31.7), fract(n * 53.9)) - .5) * vec3(.55, 1.05, .55); }
  float landed; 
  vec3 place(float t) {
    float n = aBall.w, kind = aSlip.x, o = aSlip.y; int k = int(kind + .5); vec4 spot = uSpot[k];
    float s = smoothstep(n * .55, n * .55 + .45, uSort);
    vec3 p = mix(flock(aBall.xyz, n, t), ribbon(kind, o, n, t), s);
    float start = o * .74, u = clamp((uLand - start) / .26, 0., 1.), e = u * u * (3. - 2. * u);
    vec3 home = vec3(spot.x + (fract(n * 91.) - .5) * .07, .012 + o * spot.z * (1. - uPress * .985), spot.y + (fract(n * 57.) - .5) * .07);
    // Come in over the stack, then drop onto it.
    vec3 above = home + vec3(0., 1.6, 0.); vec3 q = mix(p, above, smoothstep(0., .72, e)); q = mix(q, home, smoothstep(.6, 1., e));
    landed = smoothstep(.55, .95, e);
    // Slips keep a little distance from the camera, the way birds do.
    vec3 away = q - uEye.xyz; float d = length(away); q = mix(q, uEye.xyz + away / max(d, .001) * sqrt(d * d + uEye.w * uEye.w), 1. - landed); return q; }`;

export function createFlock(count: number, sheet: THREE.Texture, spots: Spots) {
  const g = new THREE.InstancedBufferGeometry(), card = new THREE.PlaneGeometry(1, SHEET.h / SHEET.w, 6, 1);
  g.index = card.index; g.setAttribute("position", card.attributes.position); g.setAttribute("uv", card.attributes.uv); g.setAttribute("normal", card.attributes.normal);
  const ball = new Float32Array(count * 4), slip = new Float32Array(count * 4), total = KINDS.reduce((s, k) => s + k.count, 0), order = Array.from({ length: count }, (_, i) => i);
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = count - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  let at = 0;
  KINDS.forEach((k, kind) => {
    const many = kind === KINDS.length - 1 ? count - at : Math.round((k.count / total) * count);
    for (let i = 0; i < many; i++) {
      const s = order[at++], a = rnd() * Math.PI * 2, z = rnd() * 2 - 1, r = Math.cbrt(rnd()), m = Math.sqrt(1 - z * z);
      ball.set([Math.cos(a) * m * r, z * r, Math.sin(a) * m * r, rnd()], s * 4);
      slip.set([kind, (i + 1) / many, kind * SHEET.cols + Math.floor(rnd() * SHEET.cols), rnd() - 0.5], s * 4);
    }
  });
  g.setAttribute("aBall", new THREE.InstancedBufferAttribute(ball, 4)); g.setAttribute("aSlip", new THREE.InstancedBufferAttribute(slip, 4)); g.instanceCount = count;

  const uniforms = { uTime: { value: 0 }, uSort: { value: 0 }, uLand: { value: 0 }, uPress: { value: 0 }, uEye: { value: new THREE.Vector4(0, 0, 0, 0) }, uSpot: { value: KINDS.map((k, i) => new THREE.Vector4(spots[i][0], spots[i][1], (k.count / KINDS[0].count) * TALLEST, 0)) }, uKind: { value: KINDS.map((k) => new THREE.Color(k.color)) } };
  const head = `#include <common>\n${MOVE}\nvarying float vKind; varying float vCell;\nvec3 fx, fy, fz, at;
    void frame() { at = place(uTime); float down = landed; vec3 next = place(uTime + .12); vec3 way = next - at; way = length(way) > 1e-4 ? normalize(way) : vec3(0., 0., -1.); landed = down;
      float n = aBall.w; vec3 up = normalize(vec3(sin(uTime * .7 + n * 6.) * .55 + sin(n * 40.) * .4, 1., cos(uTime * .6 + n * 9.) * .5)); float turn = aSlip.w * .07;
      fy = normalize(mix(way, vec3(sin(turn), 0., -cos(turn)), down)); fz = normalize(mix(up, vec3(0., 1., 0.), down)); fx = normalize(cross(fy, fz)); fz = cross(fx, fy); }
    vec3 bend(vec3 p, out vec3 nn) { float flap = sin(uTime * (7. + aBall.w * 4.) + aBall.w * 50.) * .55 + .18; flap *= 1. - landed; float s = sign(p.x), c = cos(flap), q = sin(flap); float size = mix(.62, 2.05, landed); nn = normalize(vec3(-s * q, 0., c)); vec3 l = vec3(p.x * c, p.y, abs(p.x) * q) * size; return l; }`;
  const material = new THREE.MeshStandardMaterial({ map: sheet, roughness: 0.82, side: THREE.DoubleSide });
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", head)
      .replace("#include <beginnormal_vertex>", "frame(); vec3 bent; vec3 local = bend(position, bent); vec3 objectNormal = fx * bent.x + fy * bent.y + fz * bent.z; vKind = aSlip.x; vCell = aSlip.z;")
      .replace("#include <begin_vertex>", "vec3 transformed = at + fx * local.x + fy * local.y + fz * local.z;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vKind; varying float vCell; uniform vec3 uKind[6];")
      .replace("#include <map_fragment>", `vec2 cell = vec2(mod(vCell, ${f(SHEET.cols)}), floor(vCell / ${f(SHEET.cols)})); vec2 at = (cell + vec2(vMapUv.x, 1. - vMapUv.y)) / vec2(${f(SHEET.cols)}, ${f(SHEET.rows)});
        vec4 face = texture2D(map, vec2(at.x, 1. - at.y)); int k = int(vKind + .5); diffuseColor.rgb = gl_FrontFacing ? face.rgb : uKind[k];`);
  };
  const depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  depth.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniforms); s.vertexShader = s.vertexShader.replace("#include <common>", head).replace("#include <begin_vertex>", "frame(); vec3 bent; vec3 local = bend(position, bent); vKind = 0.; vCell = 0.; vec3 transformed = at + fx * local.x + fy * local.y + fz * local.z;"); };
  const mesh = new THREE.Mesh(g, material); mesh.customDepthMaterial = depth; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  return { mesh, uniforms };
}

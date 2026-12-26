import * as THREE from "three";
import { loadTexture } from "@/lib/cinema/stage";
import { ASSETS } from "@/lib/field-day/assets";

/** The sheet has four columns and three rows. This is how often each stem grows in the field, and how tall. */
const KINDS = [
  { cell: 0, share: 1.5, size: 0.92 }, { cell: 1, share: 1.3, size: 0.96 }, { cell: 2, share: 0.9, size: 0.74 }, { cell: 3, share: 1.1, size: 0.84 },
  { cell: 4, share: 0.7, size: 0.84 }, { cell: 5, share: 0.5, size: 0.78 }, { cell: 6, share: 0.9, size: 0.72 }, { cell: 7, share: 0.7, size: 1.22 },
  { cell: 9, share: 11, size: 0.72 }, { cell: 10, share: 1.2, size: 0.8 }, { cell: 11, share: 0.5, size: 0.9 },
];
const TOTAL = KINDS.reduce((n, k) => n + k.share, 0);

/** The same field on every visit. */
function seeded(seed: number) {
  let s = seed;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Height of the ground. The field is a shallow valley, so the far flowers climb up both sides of the picture. */
const ground = (x: number) => 2.3 * (1 - Math.exp(-0.011 * x * x));

const light = {
  uTime: { value: 0 }, uDay: { value: 0 }, uSink: { value: 0 }, uFade: { value: 1 },
  uHaze: { value: new THREE.Color() }, uTop: { value: new THREE.Color() }, uSun: { value: new THREE.Vector2(0.1, 0.35) },
};

const flowerVertex = `
  attribute vec4 aSpot; attribute vec4 aLook;
  uniform float uTime, uSink; varying vec2 vUv; varying float vNear, vFar, vUp, vShade;
  void main(){
    float size = aSpot.w, seed = aLook.y, grass = step(8.5, aLook.x) * step(aLook.x, 9.5);
    vec2 q = vec2(position.x * aLook.z * (1.0 + grass * 0.55), position.y);
    float bend = q.y * q.y;
    float gust = sin(uTime * 0.9 + aSpot.x * 0.55 + aSpot.z * 0.35) * 0.5 + 0.5;
    float sway = (sin(uTime * (1.3 + seed) + seed * 40.0) * 0.045 + gust * 0.085 + (seed - 0.5) * 0.22) * bend;
    vec3 at = vec3(aSpot.x, aSpot.y - uSink * (0.8 + seed), aSpot.z);
    vec4 mv = viewMatrix * vec4(at, 1.0);
    // Stems always face the camera, but keep growing straight up.
    vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    mv.xyz += vec3(q.x + sway, 0.0, 0.0) * size + up * (q.y - 0.012) * size;
    gl_Position = projectionMatrix * mv;
    float cell = aLook.x;
    vUv = (vec2(mod(cell, 4.0), 2.0 - floor(cell / 4.0)) + vec2(position.x + 0.5, position.y)) / vec2(4.0, 3.0);
    vNear = -mv.z; vFar = smoothstep(9.0, 46.0, -mv.z); vUp = q.y; vShade = 0.86 + seed * 0.24;
  }`;
const flowerFragment = `
  uniform sampler2D uMap; uniform float uDay, uFade; uniform vec3 uHaze; varying vec2 vUv; varying float vNear, vFar, vUp, vShade;
  void main(){
    // Close to the lens a stem goes soft, the way it would in a photograph.
    float soft = smoothstep(1.9, 0.5, vNear) * 4.2;
    vec4 c = texture2D(uMap, vUv, soft - 0.5);
    float a = c.a * smoothstep(0.22, 0.75, vNear) * uFade;
    if (a < 0.01) discard;
    vec3 col = c.rgb * vShade * mix(0.42, 1.06, smoothstep(0.02, 0.62, vUp));
    // The foot of every stem disappears into the shade of the grass.
    col = mix(mix(vec3(0.045, 0.085, 0.020), vec3(0.075, 0.200, 0.022), uDay), col, smoothstep(0.02, 0.24, vUp));
    a *= smoothstep(0.0, 0.10, vUp);
    vec3 dawn = col * vec3(1.02, 0.80, 0.76) + vec3(0.10, 0.025, 0.01) * vUp;
    col = mix(dawn, col * vec3(1.10, 1.06, 0.97), uDay);
    gl_FragColor = vec4(mix(col, uHaze, vFar * 0.72), a);
  }`;

const quad = () => {
  const g = new THREE.InstancedBufferGeometry();
  const plane = new THREE.PlaneGeometry(1, 1, 1, 5).translate(0, 0.5, 0);
  g.index = plane.index;
  g.setAttribute("position", plane.attributes.position);
  return g;
};

/**
 * A field of cut-out stems. They only ever overlap back to front, because the camera always flies the same way,
 * so sorting them once is enough and every petal keeps its soft edge. `cuts` splits the field where words stand.
 */
export async function createMeadow(renderer: THREE.WebGLRenderer, cuts: number[], small: boolean) {
  const map = await loadTexture(`${ASSETS}/flowers.webp`, renderer);
  const scene = new THREE.Scene();
  const random = seeded(7);
  const START = 5, END = -64;
  const stems: { spot: number[]; look: number[] }[] = [];
  const add = (x: number, z: number, grow = 1) => {
    let pick = random() * TOTAL;
    const kind = KINDS.find((k) => (pick -= k.share) <= 0) ?? KINDS[0];
    const size = kind.size * (0.78 + random() * 0.42) * grow;
    stems.push({ spot: [x, ground(x), z, size], look: [kind.cell, random(), random() < 0.5 ? -1 : 1, 0] });
  };
  const count = small ? 5200 : 10000;
  for (let i = 0; i < count; i++) {
    const z = START + (END - START) * Math.pow(random(), 0.92);
    // Wide where it is far away, and a little lower along the line the camera flies.
    const x = (random() * 2 - 1) * (small ? 2.2 + 5 * random() : 4 + 9 * random());
    add(x, z, 0.62 + 0.42 * Math.min(1, Math.abs(x) / 1.5));
  }
  stems.sort((a, b) => a.spot[2] - b.spot[2]);

  const material = new THREE.ShaderMaterial({ uniforms: { ...light, uMap: { value: map } }, vertexShader: flowerVertex, fragmentShader: flowerFragment, transparent: true, depthWrite: false });
  const edges = [-Infinity, ...[...cuts].sort((a, b) => a - b), Infinity];
  for (let i = 1; i < edges.length; i++) {
    const part = stems.filter((s) => s.spot[2] > edges[i - 1] && s.spot[2] <= edges[i]);
    const g = quad();
    g.setAttribute("aSpot", new THREE.InstancedBufferAttribute(new Float32Array(part.flatMap((s) => s.spot)), 4));
    g.setAttribute("aLook", new THREE.InstancedBufferAttribute(new Float32Array(part.flatMap((s) => s.look)), 4));
    g.instanceCount = part.length;
    const mesh = new THREE.Mesh(g, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = i * 2;
    scene.add(mesh);
  }

  const soil = new THREE.PlaneGeometry(90, 100, 90, 1).rotateX(-Math.PI / 2).translate(0, 0, -30);
  const p = soil.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i)) - 0.02);
  const floor = new THREE.Mesh(soil, new THREE.ShaderMaterial({
    uniforms: light, transparent: true, depthWrite: false,
    vertexShader: `uniform float uSink; varying float vFar; varying vec2 vP; void main(){ vec4 mv = viewMatrix * vec4(position - vec3(0.0, uSink * 1.2, 0.0), 1.0); vFar = -mv.z; vP = position.xz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uHaze; uniform float uDay, uFade; varying float vFar; varying vec2 vP; void main(){ vec3 g = mix(vec3(0.045, 0.085, 0.020), vec3(0.075, 0.200, 0.022), uDay); g *= 0.9 + 0.2 * sin(vP.x * 3.0) * sin(vP.y * 2.3); gl_FragColor = vec4(mix(g, uHaze, smoothstep(9.0, 46.0, vFar) * 0.72), uFade); }`,
  }));
  floor.renderOrder = 1;
  scene.add(floor);

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { ...light, uAspect: { value: 1.6 } }, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }`,
    fragmentShader: `
      uniform vec3 uHaze, uTop; uniform vec2 uSun; uniform float uAspect, uDay, uFade; varying vec2 vUv;
      void main(){
        vec2 d = (vUv - uSun) * vec2(uAspect, 1.0); float r = length(d);
        vec3 c = mix(uHaze, uTop, smoothstep(0.30, 1.0, vUv.y));
        c += vec3(1.0, 0.62, 0.30) * exp(-r * 3.2) * mix(0.34, 0.10, uDay) * uFade;
        c = mix(c, vec3(1.0, 0.93, 0.74), smoothstep(0.108, 0.104, r) * uFade);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = 0;
  scene.add(sky);
  return { scene, light, map, sky: sky.material as THREE.ShaderMaterial, quad };
}

/** Big letters standing in the field like a sign. They grow out of the ground and go back into it. */
export function createSign(lines: string[], color: string, font: string) {
  const size = 300, lead = 0.92;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  ctx.font = `400 ${size}px ${font}`;
  const wide = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 40;
  canvas.width = Math.ceil(wide);
  canvas.height = Math.ceil(size * (lead * lines.length + 0.42));
  ctx.font = `400 ${size}px ${font}`;
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  lines.forEach((l, i) => ctx.fillText(l, canvas.width / 2, size * (0.9 + i * lead)));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const uniforms = { uMap: { value: map }, uFade: { value: 1 } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, canvas.height / canvas.width).translate(0, canvas.height / canvas.width / 2, 0), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vUv; varying float vY; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uFade; varying vec2 vUv; varying float vY; void main(){ vec4 c = texture2D(uMap, vUv); float a = c.a * smoothstep(0.0, 0.06, vY) * uFade; if (a < 0.01) discard; gl_FragColor = vec4(c.rgb, a); }`,
  }));
  return { mesh, uniforms, ratio: canvas.height / canvas.width };
}

/** The last scene: stems fly out of the field in a spiral and land in the wrapping paper. */
export async function createBunch(renderer: THREE.WebGLRenderer, flowers: THREE.Texture, small: boolean) {
  const map = await loadTexture(`${ASSETS}/bouquet.webp`, renderer);
  const group = new THREE.Group();
  const uniforms = { uMap: { value: map }, uGrow: { value: 0 }, uTime: light.uTime };
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(2, 3), new THREE.ShaderMaterial({
    uniforms, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform sampler2D uMap; uniform float uGrow; varying vec2 vUv;
      void main(){
        vec4 c = texture2D(uMap, vUv, -0.4);
        // The paper is there first. The flowers fill it from the ribbon outwards, along a petal-shaped edge.
        vec2 d = (vUv - vec2(0.5, 0.29)) * vec2(1.0, 1.5); float a = atan(d.x, d.y);
        float edge = length(d) + 0.028 * sin(a * 11.0) + 0.018 * sin(a * 23.0 + 1.0);
        bool blue = c.b > c.r * 1.25 && c.b > c.g * 1.12;
        float wrap = 1.0 - smoothstep(0.40, 0.44, vUv.y);
        float on = max(smoothstep(edge - 0.012, edge + 0.012, uGrow * 1.25), blue ? wrap : 1.0 - smoothstep(0.27, 0.285, vUv.y));
        float alpha = c.a * on; if (alpha < 0.01) discard;
        gl_FragColor = vec4(c.rgb * 1.04, alpha);
      }`,
  }));
  paper.renderOrder = 100;
  group.add(paper);

  const random = seeded(21);
  const COUNT = small ? 60 : 96;
  const kinds = [0, 1, 2, 3, 4, 5, 6, 7, 10, 11];
  const g = quad();
  const from: number[] = [], to: number[] = [], look: number[] = [];
  for (let i = 0; i < COUNT; i++) {
    const a = (random() * 2 - 1) * 1.15, r = 0.45 + 1.15 * Math.sqrt(i / COUNT);
    to.push(Math.sin(a) * r * 0.78, -0.62 + Math.cos(a) * r, i / COUNT, a);
    from.push((random() * 2 - 1) * 4.2, -2.4 - random() * 1.2, (random() * 2 - 1) * 2.4, random());
    look.push(kinds[Math.floor(random() * kinds.length)], 0.62 + random() * 0.34, random() < 0.5 ? -1 : 1);
  }
  g.setAttribute("aFrom", new THREE.InstancedBufferAttribute(new Float32Array(from), 4));
  g.setAttribute("aTo", new THREE.InstancedBufferAttribute(new Float32Array(to), 4));
  g.setAttribute("aLook", new THREE.InstancedBufferAttribute(new Float32Array(look), 3));
  g.instanceCount = COUNT;
  const fly = { uMap: { value: flowers }, uFly: { value: 0 } };
  const stems = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: fly, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `
      attribute vec4 aFrom, aTo; attribute vec3 aLook; uniform float uFly; varying vec2 vUv; varying float vA, vSoft;
      void main(){
        float t = clamp((uFly - aTo.z * 0.52) / 0.48, 0.0, 1.0);
        float e = t * t * (3.0 - 2.0 * t), turn = (1.0 - e) * (3.4 + aFrom.w * 2.6), wide = sin(e * 3.14159) * (0.9 + aFrom.w);
        vec3 at = mix(vec3(aFrom.xyz), vec3(aTo.xy, 0.02), e);
        at.y += sin(e * 3.14159) * 0.9; at.x += sin(turn) * wide; at.z += cos(turn) * wide * 0.8;
        float roll = -aTo.w * e * 0.8 + (1.0 - e) * (aFrom.w - 0.5) * 7.0 * smoothstep(0.0, 0.25, t);
        vec2 q = vec2(position.x * aLook.z, position.y - 0.74) * aLook.y * mix(1.0, 0.82, e) * smoothstep(0.0, 0.08, t);
        q = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * q;
        vec4 mv = modelViewMatrix * vec4(at, 1.0); mv.xy += q; gl_Position = projectionMatrix * mv;
        vUv = (vec2(mod(aLook.x, 4.0), 2.0 - floor(aLook.x / 4.0)) + vec2(position.x + 0.5, position.y)) / vec2(4.0, 3.0);
        vA = smoothstep(0.0, 0.05, t) * (1.0 - smoothstep(0.93, 1.0, t)); vSoft = smoothstep(2.6, 1.2, -mv.z) * 4.0;
      }`,
    fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying float vA, vSoft; void main(){ vec4 c = texture2D(uMap, vUv, vSoft - 0.4); if (c.a * vA < 0.01) discard; gl_FragColor = vec4(c.rgb * 1.05, c.a * vA); }`,
  }));
  stems.frustumCulled = false;
  stems.renderOrder = 101;
  group.add(stems);
  return { group, uniforms, fly };
}

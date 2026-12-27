import * as THREE from "three";
import { loadTexture, type Stage } from "@/lib/cinema/stage";
import { ASSETS } from "@/lib/ines-varga/assets";
import { PRINTS } from "@/lib/ines-varga/data";

const DROPS = 8;
export const TRAY_W = 0.76;
export const TRAY_D = 0.56;
const LEVEL = 0.052; // height of the developer in the tray

/** Shared by the paper and the liquid, so the picture bends exactly under the waves you see. */
const WAVES = `
  uniform float uTime, uRock; uniform vec4 uDrops[${DROPS}];
  float waveAt(vec2 p){
    float h = sin(p.x * 13.0 + uTime * 1.7) * 0.55 + sin(p.x * 7.0 - p.y * 17.0 - uTime * 1.25) * 0.4 + sin(p.y * 24.0 + p.x * 11.0 + uTime * 2.3) * 0.18 + sin(p.x * 41.0 - p.y * 33.0 + uTime * 3.1) * 0.06;
    h *= uRock;
    for (int i = 0; i < ${DROPS}; i++) {
      vec4 d = uDrops[i];
      if (d.w <= 0.0) continue;
      float r = distance(p, d.xy), front = r - d.z * 0.26;
      h += d.w * sin(front * 90.0) * exp(-front * front * 420.0) * exp(-d.z * 1.35) * 1.6;
    }
    return h * 0.0021;
  }
  vec3 waveNormal(vec2 p){ float e = 0.0025; float h = waveAt(p); return normalize(vec3((h - waveAt(p + vec2(e, 0.0))) / e, 1.0, (h - waveAt(p + vec2(0.0, e))) / e)); }`;

/** Red safelight that turns into daylight from an open door on the left. */
const LIGHT = `
  uniform float uDay;
  vec3 lampAt(vec3 p){
    vec3 l = vec3(0.62, 1.05, -0.35) - p;
    float red = 1.35 / (0.55 + dot(l, l)) * (0.35 + 0.65 * max(0.0, normalize(l).y));
    float wedge = smoothstep(-0.25, 0.55, uDay * 7.0 - 2.6 - p.x * 0.8 + p.y * 0.25);
    return mix(vec3(1.0, 0.045, 0.012) * red * 1.25, vec3(1.0, 0.965, 0.90) * (0.92 + 0.5 * smoothstep(1.9, -1.7, p.x)), wedge);
  }`;

function round(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2).lineTo(w / 2 - r, -h / 2).quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r).lineTo(w / 2, h / 2 - r).quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2).lineTo(-w / 2 + r, h / 2).quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r).lineTo(-w / 2, -h / 2 + r).quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

/** Plain things (tray, table, wall, string) share this simple material, lit by the same lamp and door. */
function plain(color: THREE.ColorRepresentation, gloss: number, shared: Record<string, THREE.IUniform>, noise = 0) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uColor: { value: new THREE.Color(color) }, uGloss: { value: gloss }, uNoise: { value: noise } },
    vertexShader: `varying vec3 vP, vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uGloss, uNoise; varying vec3 vP, vN; ${LIGHT}
      float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec3 n = normalize(gl_FrontFacing ? vN : -vN), v = normalize(cameraPosition - vP);
        vec3 l = normalize(mix(vec3(0.62, 1.05, -0.35) - vP, vec3(-2.5, 1.6, 1.2) - vP, uDay));
        float d = 0.22 + 0.78 * max(0.0, dot(n, l));
        float s = pow(max(0.0, dot(reflect(-l, n), v)), 60.0) * uGloss;
        vec2 q = abs(n.y) > 0.5 ? vP.xz : vP.xy;
        float grain = 1.0 - uNoise * (noise(q * vec2(5.0, 60.0)) * 0.5 + noise(q * 9.0) * 0.5);
        gl_FragColor = vec4((uColor * d * grain + s) * lampAt(vP), 1.0);
      }`,
  });
}

/** A sheet of photographic paper. uDev is how far the picture has come up, uWet whether it lies under the liquid. */
function paper(map: THREE.Texture, shared: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...shared, uMap: { value: map }, uDev: { value: 0 }, uWet: { value: 0 }, uCurl: { value: 0 }, uSway: { value: 0 } },
    vertexShader: `uniform float uCurl, uSway; varying vec2 vUv; varying vec3 vP, vN;
      void main(){
        vUv = uv; vec3 p = position;
        p.z += uCurl * (p.x * p.x * 1.2 + p.y * p.y * 0.5) + uSway * (0.18 - p.y) * (0.18 - p.y);
        vec3 n = normalize(vec3(-uCurl * 2.4 * p.x, -uCurl * p.y + uSway * 2.0 * (0.18 - p.y), 1.0));
        vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * n);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uDev, uWet; varying vec2 vUv; varying vec3 vP, vN; ${WAVES} ${LIGHT}
      float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        vec3 wn = waveNormal(vP.xz);
        vec2 uv = vUv + wn.xz * vec2(1.0, -1.5) * 0.11 * uWet;
        // Paper has a white border. The picture sits inside it.
        vec2 b = (uv - vec2(0.045, 0.062)) / (1.0 - 2.0 * vec2(0.045, 0.062));
        float inside = step(0.0, b.x) * step(b.x, 1.0) * step(0.0, b.y) * step(b.y, 1.0);
        float pic = dot(texture2D(uMap, clamp(b, 0.0, 1.0)).rgb, vec3(0.299, 0.587, 0.114));
        // Shadows come up first, then the greys, in soft uneven clouds where the liquid is fresher.
        float cloud = noise(uv * vec2(4.2, 2.8) + 3.1) * 0.6 + noise(uv * 11.0) * 0.4;
        float dark = 1.0 - pow(pic, 0.4545);
        float t = clamp(uDev * 2.1 - (1.0 - dark) * 0.55 - cloud * 0.5, 0.0, 1.0);
        float ink = dark * t * t * (3.0 - 2.0 * t);
        float tone = pow(1.0 - ink * inside, 2.2) * 0.90 + 0.012;
        vec3 c = vec3(tone) * mix(vec3(1.0), vec3(1.0, 0.985, 0.955), uDay);
        if (!gl_FrontFacing) c = vec3(0.8);
        float net = 0.0;
        if (uWet > 0.01) {
          // Bright web of light the waves throw on the paper.
          vec2 e = vec2(0.006, 0.0);
          float lap = waveAt(vP.xz + e.xy) + waveAt(vP.xz - e.xy) + waveAt(vP.xz + e.yx) + waveAt(vP.xz - e.yx) - 4.0 * waveAt(vP.xz);
          net = clamp(-lap * 4200.0, -0.35, 1.3) * uWet;
        }
        vec3 n = normalize(gl_FrontFacing ? vN : -vN);
        float shade = 0.72 + 0.28 * abs(dot(n, normalize(vec3(-0.5, 0.8, 0.6))));
        gl_FragColor = vec4(c * lampAt(vP) * shade * (1.0 + net * 0.55) * mix(1.0, 0.86, uWet), 1.0);
      }`,
  });
}

/** The developer: almost clear, so what you see is the lamp sliding over the waves. */
function liquid(shared: Record<string, THREE.IUniform>) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(TRAY_W - 0.03, TRAY_D - 0.03), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: shared,
    vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vP; ${WAVES} ${LIGHT}
      void main(){
        vec3 n = waveNormal(vP.xz), v = normalize(cameraPosition - vP), r = reflect(-v, n);
        vec3 l = vec3(0.62, 1.05, -0.35) - vP;
        float lamp = pow(max(0.0, dot(r, normalize(l))), 260.0) * 2.6 + pow(max(0.0, dot(r, normalize(l))), 22.0) * 0.10;
        float door = smoothstep(0.02, 0.10, r.y) * smoothstep(-0.35, -0.55, r.x) * 0.5;
        float f = 0.02 + 0.6 * pow(1.0 - max(0.0, dot(n, v)), 5.0);
        vec3 c = mix(vec3(1.0, 0.10, 0.035) * (lamp + f * 0.25), vec3(1.0, 0.98, 0.94) * (door + f * 0.6 + lamp * 0.2), uDay);
        gl_FragColor = vec4(c, clamp(max(c.r, c.b) + 0.10, 0.0, 1.0));
      }`,
  }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = LEVEL;
  m.renderOrder = 4;
  return m;
}

export async function createDarkroom(stage: Stage, progress: (n: number) => void) {
  const drops = Array.from({ length: DROPS }, () => new THREE.Vector4(0, 0, 9, 0));
  const shared = { uTime: { value: 0 }, uRock: { value: 0.6 }, uDrops: { value: drops }, uDay: { value: 0 } };
  let done = 0;
  const maps = await Promise.all(PRINTS.map((p) => loadTexture(`${ASSETS}/${p.id}.webp`, stage.renderer).then((t) => { progress(++done / PRINTS.length); return t; })));

  const world = new THREE.Group();
  const table = new THREE.Mesh(new THREE.PlaneGeometry(18, 3.4), plain(0x54483f, 0.25, shared, 0.35));
  table.rotation.x = -Math.PI / 2;
  table.position.set(0, -0.004, 0.2);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), plain(0xd8d2c6, 0, shared, 0.1));
  wall.position.set(0, 1.4, -1.5);
  world.add(table, wall);

  // The enamel tray: a rolled rim, sloping sides and a white floor.
  const enamel = plain(0xf1ece2, 0.55, shared);
  const rim = new THREE.ExtrudeGeometry((() => { const s = round(TRAY_W + 0.03, TRAY_D + 0.03, 0.045); s.holes.push(round(TRAY_W - 0.012, TRAY_D - 0.012, 0.034)); return s; })(), { depth: 0.075, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 4, curveSegments: 12 });
  rim.rotateX(-Math.PI / 2);
  const floor = plain(0xb9b0a2, 0.3, shared, 0.08);
  const base = new THREE.ShapeGeometry(round(TRAY_W, TRAY_D, 0.036), 12);
  base.rotateX(-Math.PI / 2);
  base.translate(0, 0.006, 0);
  const tray = new THREE.Group();
  tray.add(new THREE.Mesh(rim, enamel), new THREE.Mesh(base, floor), liquid(shared));
  world.add(tray);

  const sheet = new THREE.PlaneGeometry(0.6, 0.42, 40, 28);
  const sheets = maps.map((map, i) => {
    const mesh = new THREE.Mesh(sheet, paper(map, shared));
    mesh.userData.i = i;
    world.add(mesh);
    return mesh;
  });

  // The drying line, with wooden pegs.
  const GAP = 0.8;
  const lineX = (i: number) => (i - (PRINTS.length - 1) / 2) * GAP;
  const sag = (x: number) => 1.62 - 0.035 * Math.cos((x / GAP) * Math.PI * 2) * 0.3 - 0.03 * (1 - (x / 3.2) ** 2);
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 41 }, (_, i) => { const x = -3.4 + i * 0.17; return new THREE.Vector3(x, sag(x), -1.02); }));
  world.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.0028, 6), plain(0xbfb5a2, 0, shared)));
  const peg = new THREE.BoxGeometry(0.014, 0.075, 0.018);
  const wood = plain(0xc99b62, 0.05, shared, 0.4);
  PRINTS.forEach((_, i) => [-0.22, 0.22].forEach((o) => {
    const m = new THREE.Mesh(peg, wood);
    m.position.set(lineX(i) + o, sag(lineX(i) + o) - 0.012, -1.01);
    m.rotation.z = o * 0.2;
    world.add(m);
  }));
  stage.scene.add(world);

  let next = 0;
  return {
    sheets, shared, table: table.material as THREE.ShaderMaterial, tray, lineX, sag, level: LEVEL,
    /** Something touched the liquid here. */
    drop(x: number, z: number, power = 1) {
      if (Math.abs(x) > TRAY_W / 2 || Math.abs(z) > TRAY_D / 2) return;
      drops[next].set(x, z, 0, power);
      next = (next + 1) % DROPS;
    },
    tick(dt: number, time: number) {
      shared.uTime.value = time;
      for (const d of drops) { d.z += dt; if (d.z > 4) d.w = 0; }
    },
  };
}

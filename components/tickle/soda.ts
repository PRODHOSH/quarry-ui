import * as THREE from "three";
import { loadTexture } from "@/lib/cinema/stage";
import { ASSETS } from "@/lib/tickle/assets";

/** One height for the drink, read by the liquid, the bubbles and the fruit, so they always agree. */
export const drink = {
  uTime: { value: 0 }, uLevel: { value: -0.2 }, uSlosh: { value: 0 }, uAspect: { value: 1.6 }, uLight: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() },
};
const WAVE = `
  uniform float uTime, uLevel, uSlosh, uAspect;
  float wave(float x, float k){
    x *= uAspect;
    return uLevel + sin(x * 3.1 + uTime * 1.5 + k) * (0.008 + uSlosh * 0.030) + sin(x * 6.7 - uTime * 2.2 + k * 2.0) * (0.004 + uSlosh * 0.014)
      + (x - uAspect * 0.5) * sin(uTime * 2.6) * uSlosh * 0.05;
  }
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`;

const flat = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const screen = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string, order: number) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, vertexShader: flat, fragmentShader, transparent: true, depthTest: false, depthWrite: false }));
  m.frustumCulled = false;
  m.renderOrder = order;
  return m;
};

/** The flat colour behind everything. The next colour bursts out from behind the can. */
export function createBackdrop() {
  const u = { uFrom: { value: new THREE.Color() }, uTo: { value: new THREE.Color() }, uOpen: { value: 0 }, uAspect: drink.uAspect, uTime: drink.uTime, uAt: { value: new THREE.Vector2(0.5, 0.5) } };
  const mesh = screen(u, `
    uniform vec3 uFrom, uTo; uniform float uOpen, uAspect, uTime; uniform vec2 uAt; varying vec2 vUv;
    void main(){
      vec2 d = (vUv - uAt) * vec2(uAspect, 1.0); float r = length(d), a = atan(d.y, d.x);
      float edge = uOpen * (0.75 + uAspect * 0.62) - (1.0 - uOpen) * 0.03 + sin(a * 9.0 + uTime * 0.8) * 0.030 * uOpen;
      vec3 c = mix(uFrom, uTo, smoothstep(edge + 0.002, edge - 0.002, r));
      c *= 1.0 + 0.10 * exp(-r * r * 3.0);
      gl_FragColor = vec4(c, 1.0);
    }`, 0);
  return { mesh, u };
}

/** Giant type that wriggles. Drawn between the backdrop and the can. */
export function createWord(lines: string[], color: string, font: string) {
  const size = 420, lead = 0.86;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  ctx.font = `400 ${size}px ${font}`;
  canvas.width = Math.ceil(Math.max(...lines.map((l) => ctx.measureText(l).width)) + 60);
  canvas.height = Math.ceil(size * (lead * lines.length + 0.36));
  ctx.font = `400 ${size}px ${font}`;
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  lines.forEach((l, i) => ctx.fillText(l, canvas.width / 2, size * (0.86 + i * lead)));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const u = { uMap: { value: map }, uTime: drink.uTime, uIn: { value: 0 }, uWobble: { value: 1 } };
  const ratio = canvas.height / canvas.width;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, ratio, 90, 12), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `
      uniform float uTime, uIn, uWobble; varying vec2 vUv;
      void main(){
        vUv = uv; vec3 p = position;
        float late = clamp(abs(uIn) * 1.7 - uv.x * 0.7, 0.0, 1.0);
        p.y += (sin(uv.x * 15.0 - uTime * 3.2) * 0.010 + sin(uv.x * 31.0 + uTime * 4.7) * 0.003) * uWobble;
        p.y -= sign(uIn) * late * late * 2.2;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; void main(){ vec4 c = texture2D(uMap, vUv); if (c.a < 0.01) discard; gl_FragColor = c; }`,
  }));
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  return { mesh, u, ratio };
}

/** The drink itself, in two sheets with the can between them. */
export function createLiquid() {
  const uniforms = { ...drink };
  const back = screen(uniforms, `
    uniform vec3 uLight, uDeep; varying vec2 vUv; ${WAVE}
    void main(){
      float far = wave(vUv.x, 0.0) + 0.030, near = wave(vUv.x, 1.7) - 0.030;
      float a = smoothstep(far + 0.0015, far - 0.0015, vUv.y); if (a < 0.01) discard;
      float deep = clamp((near - vUv.y) / 1.05, 0.0, 1.0);
      // Light falls in from above in slow, uneven shafts.
      float slant = vUv.x * uAspect + vUv.y * 0.45;
      float shaft = (sin(slant * 9.0 + uTime * 0.35) * 0.5 + 0.5) * (sin(slant * 4.3 - uTime * 0.22) * 0.5 + 0.5);
      vec3 c = mix(uLight, uDeep, smoothstep(0.0, 1.0, deep)) + shaft * 0.16 * (1.0 - deep) * vec3(1.0, 0.92, 0.85);
      vec3 top = mix(uLight, vec3(1.0), 0.42);
      c = mix(c, top, smoothstep(near - 0.002, near + 0.002, vUv.y));
      gl_FragColor = vec4(c, a * 0.94);
    }`, 2);
  const front = screen(uniforms, `
    uniform vec3 uLight, uDeep; varying vec2 vUv; ${WAVE}
    void main(){
      float near = wave(vUv.x, 1.7) - 0.030, d = near - vUv.y;
      if (d < -0.012) discard;
      float body = smoothstep(-0.0015, 0.0015, d);
      // Foam: a crowd of small bubbles that thins out just under the surface.
      vec2 g = vec2(vUv.x * uAspect, d) * 88.0; g.y += hash(vec2(floor(g.x), 3.0)) * 5.0; vec2 id = floor(g), f = fract(g) - 0.5;
      f += (vec2(hash(id + 7.0), hash(id + 13.0)) - 0.5) * 0.45;
      float h = hash(id + floor(uTime * 2.0 + hash(id) * 6.0));
      float bubble = smoothstep(0.0, -0.06, length(f) - mix(0.10, 0.30, hash(id + 21.0))) * step(h, exp(-max(d, 0.0) * 42.0) * 0.85) * step(-0.010, d);
      float line = smoothstep(0.006, 0.0, abs(d));
      vec3 c = mix(uLight, uDeep, clamp(d, 0.0, 1.0) * 0.6);
      float a = body * mix(0.16, 0.34, clamp(d * 1.4, 0.0, 1.0));
      c = mix(c, vec3(1.0, 0.97, 0.93), max(line * 0.8, bubble * 0.75)); a = max(a, max(line * 0.75, bubble * 0.7));
      gl_FragColor = vec4(c, a);
    }`, 20);
  return { back, front };
}

const quad = (n: number, attributes: Record<string, { size: number; make: (i: number) => number[] }>) => {
  const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1);
  g.index = p.index;
  g.setAttribute("position", p.attributes.position);
  g.setAttribute("uv", p.attributes.uv);
  for (const [name, { size, make }] of Object.entries(attributes)) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => make(i)).flat()), size));
  g.instanceCount = n;
  return g;
};

/** Bubbles live on the screen, not in the room, so there are always enough of them wherever the camera goes. */
export function createBubbles(count: number, order: number, big: number) {
  const u = { ...drink, uRush: { value: 0 } };
  const mesh = new THREE.Mesh(quad(count, { aSeed: { size: 4, make: () => [Math.random(), Math.random(), Math.random(), Math.pow(Math.random(), 7)] } }), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: `
      attribute vec4 aSeed; uniform float uRush; varying vec2 vUv; varying float vA; ${WAVE}
      void main(){
        float size = mix(0.003, 0.013, aSeed.z) + aSeed.w * ${big.toFixed(3)};
        float y = fract(aSeed.y + (uTime * (0.06 + aSeed.z * 0.16) + uRush * (0.6 + aSeed.z))) * 1.2 - 0.1;
        float x = aSeed.x + sin(uTime * (1.0 + aSeed.y * 2.0) + aSeed.x * 60.0) * 0.004;
        float top = wave(x, 1.7) - 0.03 - size;
        vA = smoothstep(top + 0.004, top - 0.01, y); vUv = uv - 0.5;
        // Wobble grows with size, the way big bubbles never stay round.
        float squash = 1.0 + sin(uTime * 7.0 + aSeed.x * 50.0) * 0.12 * smoothstep(0.012, 0.05, size);
        vec2 at = vec2(x, y) + position.xy * 2.0 * vec2(size / uAspect * squash, size / squash);
        gl_Position = vec4(at * 2.0 - 1.0, 0.0, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uLight; varying vec2 vUv; varying float vA;
      void main(){
        float r = length(vUv) * 2.0; if (r > 1.0 || vA < 0.01) discard;
        float rim = pow(smoothstep(0.45, 0.97, r), 2.2) * smoothstep(1.0, 0.94, r) * (0.55 + 0.45 * smoothstep(-0.5, 0.5, vUv.y - vUv.x));
        float spot = smoothstep(0.26, 0.10, length(vUv - vec2(-0.17, 0.20))), glow = smoothstep(0.5, 0.2, length(vUv - vec2(0.12, -0.20))) * 0.35;
        float a = (rim * 0.62 + spot * 0.95 + glow * 0.35 + 0.015) * vA;
        gl_FragColor = vec4(mix(uLight, vec3(1.0, 0.98, 0.95), 0.78), clamp(a, 0.0, 1.0));
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  return { mesh, u };
}

/** Where fruit floats around the can: x, y, depth, size. Negative depth is behind the can. */
const SPOTS: [number, number, number, number][] = [
  [-3.5, 1.7, -2.6, 1.5], [3.3, -1.9, -2.2, 1.4], [4.6, 1.9, -4.5, 1.5], [-4.9, -1.6, -4.0, 1.5], [1.7, 2.6, -3.4, 1.0], [-1.9, -2.7, -3.0, 1.1],
  [2.35, 1.0, 0.9, 1.25], [-2.3, -0.75, 1.1, 1.35], [-1.6, 2.1, 1.5, 0.8], [1.5, -2.0, 1.7, 0.95], [3.5, -0.5, 2.4, 0.9], [-3.3, 0.7, 2.2, 0.85], [2.9, -2.1, 4.8, 1.3], [-2.7, 1.9, 5.0, 1.2],
];

/** Three kinds of fruit plus ice, cut from one sheet of four by four. */
export async function createFruit(renderer: THREE.WebGLRenderer) {
  const map = await loadTexture(`${ASSETS}/fruit.webp`, renderer);
  const sets = [0, 1, 2, 3].map((kind) => {
    const u = { uMap: { value: map }, uTime: drink.uTime, uIn: { value: -1 }, uSpread: { value: 1 }, uTall: { value: 0 }, uPush: { value: new THREE.Vector2() } };
    const build = (front: boolean) => {
      const spots = SPOTS.map((s, i) => ({ s, i })).filter(({ s }) => s[2] > 0 === front).sort((a, b) => a.s[2] - b.s[2]);
      const cells = kind === 3 ? [12, 13, 14, 15] : [kind * 4, kind * 4 + 1, kind * 4 + 2];
      const at = (n: number) => spots[n];
      const mesh = new THREE.Mesh(quad(spots.length, {
        aSpot: { size: 4, make: (n) => (kind === 3 ? [at(n).s[0] * 0.8 + 0.7, -at(n).s[1] * 0.9, at(n).s[2], at(n).s[3] * 0.8] : at(n).s) },
        aLook: { size: 3, make: (n) => [cells[(at(n).i * 2 + kind) % cells.length], ((at(n).i * 0.618 + kind * 0.31) % 1), at(n).i / SPOTS.length] },
      }), new THREE.ShaderMaterial({
        uniforms: u, transparent: true, depthTest: false, depthWrite: false,
        vertexShader: `
          attribute vec4 aSpot; attribute vec3 aLook; uniform float uTime, uIn, uSpread, uTall; uniform vec2 uPush; varying vec2 vUv; varying float vSoft;
          void main(){
            float seed = aLook.y, t = clamp(abs(uIn) * 1.6 - aLook.z * 0.6, 0.0, 1.0), e = t * t * (3.0 - 2.0 * t);
            // On a phone the fruit is smaller and stays clear of the words at the bottom.
            vec3 at = vec3(aSpot.x * uSpread, mix(aSpot.y, aSpot.y * 0.62 + 0.15, uTall), aSpot.z);
            at.y += sin(uTime * (0.6 + seed * 0.5) + seed * 30.0) * 0.12 + sign(uIn) * e * 8.5;
            at.xy += uPush * (0.25 + max(aSpot.z, 0.0) * 0.18);
            float a = (seed - 0.5) * 1.5 + sin(uTime * 0.45 + seed * 20.0) * 0.22 + sign(uIn) * e * (seed - 0.5) * 6.0;
            vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * position.xy * aSpot.w * mix(1.0, 0.62, uTall);
            vec4 mv = viewMatrix * vec4(at, 1.0); mv.xy += q; gl_Position = projectionMatrix * mv;
            vUv = (vec2(mod(aLook.x, 4.0), 3.0 - floor(aLook.x / 4.0)) + uv) / 4.0;
            vSoft = max(smoothstep(2.6, 5.0, at.z) * 4.6, smoothstep(-2.4, -4.6, at.z) * 2.6);
          }`,
        fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying float vSoft; void main(){ vec4 c = texture2D(uMap, vUv, vSoft - 0.5); if (c.a < 0.01) discard; gl_FragColor = vec4(c.rgb * 1.04, c.a); }`,
      }));
      mesh.frustumCulled = false;
      mesh.renderOrder = front ? 12 : 4;
      return mesh;
    };
    return { u, meshes: [build(false), build(true)] };
  });
  return { map, sets };
}

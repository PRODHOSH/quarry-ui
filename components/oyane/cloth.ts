import * as THREE from "three";

const NOISE = /* glsl */ `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;

/** Where a point of the cloth is: how it hangs, and what happens to it once the shears have passed. */
const PLACE = /* glsl */ `
  uniform vec2 uAt, uDir, uGo; uniform float uSide, uFront, uTime, uSeed, uLoose;
  vec2 line(vec2 p) { p -= uAt; return vec2(dot(p, uDir), dot(p, vec2(-uDir.y, uDir.x))); }
  float hang(vec2 p) {
    float w = noise(p * vec2(.55, .34) + uSeed + uTime * .035) * 1.15;
    float a = noise(vec2(p.x * 1.05 + w, p.y * .16 + uSeed * 3.1)), b = noise(vec2(p.x * 2.5 - w * .8, p.y * .3 + uSeed + uTime * .03)), c = noise(vec2(p.x * 5.6 + p.y * .7 + w * 2., p.y * .55));
    return (1. - sqrt(pow(a * 2. - 1., 2.) + .035)) * .58 + b * .32 + c * .07;
  }
  float free(vec2 p) { vec2 l = line(p); return clamp((uFront - l.x) / 3.1 - abs(l.y) * .1, 0., 1.); }
  vec3 place(vec2 p) {
    vec2 l = line(p); float b = l.y * uSide, f = free(p), g = f * f;
    vec3 o = vec3(p, (hang(p) - .5) * .4);
    float lip = exp(-max(b, 0.) * 4.) * smoothstep(0., .12, f) * (1. - smoothstep(.3, 1., f) * .5);
    float run = noise(vec2(l.x * 1.3 + uSeed, b * .5 - uTime * .2));
    o.z += lip * (.1 + run * .2) + sin(b * 5.2 - f * 8. + run * 6. + uTime * .5) * .13 * smoothstep(.02, .45, f);
    o.xy += uGo * g + vec2(-uDir.y, uDir.x) * uSide * lip * .1;
    o.x += sin(o.y * 1.7 + uSeed + run * 3.) * .16 * g;
    return o;
  }`;

export type ClothOptions = { color: THREE.ColorRepresentation; shine: THREE.ColorRepresentation; seed: number; at: [number, number]; angle: number; go: [[number, number], [number, number]]; z: number; chalk?: THREE.ColorRepresentation };

/**
 * One big hanging cloth that can be cut in two along a line. All of it happens on the graphics card and depends only
 * on how far the shears have come, so scrolling back up sews it together again.
 */
export function createCloth(o: ClothOptions, small: boolean) {
  const a = (o.angle * Math.PI) / 180, dir = new THREE.Vector2(Math.cos(a), Math.sin(a));
  const shared = {
    uSize: { value: new THREE.Vector2(8, 5) }, uAt: { value: new THREE.Vector2(...o.at) }, uDir: { value: dir }, uFront: { value: -99 }, uChalk: { value: -99 }, uTime: { value: 0 }, uSeed: { value: o.seed }, uLoose: { value: 0 },
    uColor: { value: new THREE.Color(o.color) }, uShine: { value: new THREE.Color(o.shine) }, uLight: { value: new THREE.Vector3(-0.62, 0.55, 0.56).normalize() }, uDim: { value: 1 }, uMark: { value: new THREE.Color(o.chalk ?? 0xf3ece0) },
    /** Soft shadows on the cloth: the garment that hangs in front, and the shears. */
    tShape: { value: null as THREE.Texture | null }, uShape: { value: new THREE.Vector4(0, 0, 1, 1) }, uShapeDark: { value: 0 }, uTool: { value: new THREE.Vector4(0, 0, 0, 0) },
  };
  const geometry = new THREE.PlaneGeometry(1, 1, small ? 150 : 260, small ? 150 : 180);
  const root = new THREE.Group();
  root.position.z = o.z;
  for (const side of [1, -1]) {
    const go = o.go[side > 0 ? 0 : 1];
    const material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { ...shared, uSide: { value: side }, uGo: { value: new THREE.Vector2(...go) } },
      vertexShader: `${NOISE}${PLACE} uniform vec2 uSize; varying vec2 vRest; varying vec3 vN, vT, vP; varying float vFold, vFree;
        void main() { vec2 p = position.xy * uSize; const float e = .018; vec3 c = place(p), x = place(p + vec2(e, 0.)) - c, y = place(p + vec2(0., e)) - c;
          vRest = p; vN = normalize(cross(x, y)); vT = normalize(x); vFold = hang(p); vFree = free(p); vP = (modelMatrix * vec4(c, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(c, 1.); }`,
      fragmentShader: `${NOISE}${PLACE} varying vec2 vRest; varying vec3 vN, vT, vP; varying float vFold, vFree;
        uniform vec3 uColor, uShine, uLight, uMark; uniform float uChalk, uDim, uShapeDark; uniform sampler2D tShape; uniform vec4 uShape, uTool;
        float ward(vec3 n, vec3 t, vec3 h, float ax, float ay) { vec3 b = cross(n, t); float nh = max(dot(n, h), .001), x = dot(h, t) / ax, y = dot(h, b) / ay; return exp(-(x * x + y * y) / (nh * nh)); }
        void main() {
          vec2 l = line(vRest); float zig = (abs(fract(l.x * 9.) - .5) * 2. - .5) * .034; float cut = (l.y + zig) * uSide; if (cut < -.0015) discard;
          vec3 v = normalize(cameraPosition - vP), n = normalize(vN); bool back = dot(n, v) < 0.; if (back) n = -n;
          // The threads: a fine twill, and a slow unevenness that every woven silk has.
          vec2 w = vRest * 210.; float twill = sin(w.x + w.y * .5) * .5 + .5; float slub = noise(vec2(vRest.x * 9., vRest.y * 240.)) - .5;
          n = normalize(n + vec3(cos(w.x + w.y * .5) * .035, slub * .05, 0.));
          vec3 t = normalize(vT - n * dot(n, vT)), h = normalize(uLight + v), h2 = normalize(normalize(vec3(.8, -.1, .45)) + v);
          float nl = dot(n, uLight), nv = max(dot(n, v), 0.);
          float deep = smoothstep(.2, .72, vFold); deep = mix(.3, 1., deep); deep = mix(deep, 1., vFree * .6);
          vec3 base = uColor * (.93 + twill * .1 + slub * .12) * (back ? .72 : 1.);
          vec3 c = base * (max(nl * .8 + .2, 0.) * 1.5 + .2 + max(n.y, 0.) * .16) * deep;
          float broad = ward(n, t, h, .62, .3), tight = ward(n, t, h, .3, .11), side = ward(n, t, h2, .5, .22);
          c += mix(base, uShine, .5) * broad * .62 * deep + uShine * tight * .5 * deep + mix(base, uShine, .3) * side * .34 * deep;
          c += base * pow(1. - nv, 3.) * 1.5 * deep;
          // Tailor's chalk, worn where the cloth is rough.
          float dash = smoothstep(.04, .07, abs(fract(l.x * 2.6) - .5) * 1.0) ; float chalk = smoothstep(.017, .009, abs(l.y)) * step(l.x, uChalk) * dash * smoothstep(.2, .55, noise(vRest * 130.) + .22) * step(uFront, l.x + .02);
          c = mix(c, uMark * (.6 + deep * .5), chalk * .9);
          c = mix(c, base * 2.2 + .04, smoothstep(.009, .0, cut) * step(l.x, uFront) * .7);
          if (uShapeDark > .001) { vec2 q = (vP.xy + vec2(-.2, .16) - uShape.xy) / uShape.zw + .5; float s = 0.; for (int i = 0; i < 8; i++) { float an = float(i) * 2.4, r = sqrt((float(i) + .5) / 8.) * .05; vec2 k = q + vec2(cos(an), sin(an)) * r; s += textureLod(tShape, k, 3.5).a * step(0., k.x) * step(k.x, 1.) * step(0., k.y) * step(k.y, 1.); } c *= 1. - s / 8. * .62 * uShapeDark; }
          if (uTool.w > .001) { vec2 q = line(vRest) - vec2(uTool.x - .06, -.12); float d = length(vec2(max(abs(q.x + .15) - .55, 0.), q.y)); c *= 1. - smoothstep(.2, .02, d) * .5 * uTool.w; }
          gl_FragColor = vec4(c * uDim, 1.); }`,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    root.add(mesh);
  }
  let reach = 5;
  return {
    root, uniforms: shared, dir, at: new THREE.Vector2(...o.at),
    size(w: number, h: number) { shared.uSize.value.set(w, h); reach = Math.abs(dir.x) * w * 0.5 + Math.abs(dir.y) * h * 0.5 + 0.2; },
    /** `chalk` and `cut` run from 0 to 1. Returns how far along the line the shears are. */
    set(chalk: number, cut: number, time: number) {
      shared.uTime.value = time;
      shared.uChalk.value = -reach + chalk * reach * 2;
      const front = cut <= 0 ? -99 : -reach + cut * (reach * 2 + 5.4);
      shared.uFront.value = front;
      root.visible = cut < 1;
      return front;
    },
  };
}

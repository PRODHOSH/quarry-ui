import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createReflections } from "@/lib/cinema/clear-stage";
import { createRealStage } from "@/lib/cinema/real-stage";
import { clamp, createReel, keys, smooth } from "@/lib/cinema/reel";
import { loadTexture } from "@/lib/cinema/stage";
import { boxUV, createSurfaces, solid } from "@/lib/cinema/surfaces";
import { ASSETS } from "@/lib/long-pour/assets";
import { LEAF, leafAt, marble } from "./art";

const TILES = { size: 1024, bump: 0.8, code: `
  float cell(vec2 u) { return fract(sin(dot(mod(floor(u * 4.), 4.), vec2(12.9898, 78.233))) * 43758.5); }
  float face(vec2 u) { vec2 g = fract(u * 4.); float e = min(min(g.x, 1. - g.x), min(g.y, 1. - g.y)); return smoothstep(.012, .05, e); }
  float high(vec2 u) { return face(u) * (.78 + (fbm(u * 7., 7., 4) - .5) * .22) + (1. - face(u)) * (.2 + noise(u * 200., 200.) * .1); }
  vec3 tint(vec2 u, float h) { vec3 c = vec3(.40, .085, .075) * (.72 + .6 * cell(u)) * (.86 + .3 * fbm(u * 9., 9., 4)); return mix(vec3(.60, .50, .42), c, smoothstep(.3, .7, face(u))); }
  float rough(vec2 u, float h) { return mix(.9, .13 + .1 * fbm(u * 14., 14., 3), face(u)); }` };
const GLAZE = { size: 512, bump: 0.25, code: `float high(vec2 u) { return .5 + (fbm(u * 5., 5., 4) - .5) * .6; } vec3 tint(vec2 u, float h) { float s = smoothstep(.77, .8, noise(u * 90., 90.)); return mix(vec3(.96 + (h - .5) * .1), vec3(.45, .36, .26), s * .5); } float rough(vec2 u, float h) { return .2 + .12 * fbm(u * 9., 9., 3); }` };

/** The cup in metres-ish units: rim radius, height, and the inside radius for a given height. */
const RIM = 0.5, inside = (y: number) => 0.2 + 0.275 * Math.pow(clamp((y - 0.06) / 0.4), 0.52);

export async function mountLongPour({ canvas, track, screen, progress }: FilmContext) {
  let wide = 1, tall = 1;
  const stage = createRealStage(canvas, { fov: 28, near: 0.08, far: 50, exposure: 1.02, ao: { radius: 0.2, strength: 0.9 }, bloom: { strength: 0.14, radius: 0.6, threshold: 1.3 }, vignette: 0.24, grain: 0.016, onResize: (w, h) => { wide = w; tall = h; } });
  const { scene, camera, renderer, small, look } = stage;
  look.uBlur.value = 0.3; look.uColour.value = 1.1;
  progress(0.2);
  const pastry = await loadTexture(`${ASSETS}/pastry.webp`, renderer); progress(0.6);
  const surfaces = createSurfaces(renderer, small), glaze = surfaces.make(GLAZE);
  scene.environment = createReflections(renderer, [{ at: [-7, 4, -2], size: [3.4, 5], power: 7, color: 0xfff1dc }, { at: [2, 7, -5], size: [5, 2.4], power: 3, color: 0xffffff }, { at: [6, 3, 5], size: [2, 4], power: 2.4, color: 0xffd9b8 }, { at: [-3, 2.4, 7], size: [2.6, 4], power: 4.2, color: 0xfff3e4 }, { at: [3.4, 6, 4], size: [3, 2], power: 3.6, color: 0xffffff }], 0x8d6f5c, 0.85);
  scene.background = new THREE.Color(0x7a2620); look.uHaze.value.set(0x7a2620); look.uHazeStart.value = 5; look.uHazeAmount.value = 0.34;

  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, to: THREE.Object3D = scene) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const table = mesh(boxUV(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), 2.4), solid(surfaces.make(TILES), { color: 0xffffff }), 0.3, 0, 0.3); table.castShadow = false;
  const lathe = (pts: number[][], n = 96) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(pts.length * 7), n);
  // The glaze repeats around the cup, so its specks stay small.
  const speck = (g: THREE.BufferGeometry, u: number, v: number) => { const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); return g; };
  const green = new THREE.MeshPhysicalMaterial({ ...glaze, color: 0xa9c274, roughness: 1, clearcoat: 0.8, clearcoatRoughness: 0.12, side: THREE.DoubleSide }), milky = new THREE.MeshPhysicalMaterial({ ...glaze, color: 0xf6efdf, roughness: 1, clearcoat: 0.8, clearcoatRoughness: 0.1, side: THREE.DoubleSide });

  const cup = new THREE.Group(); cup.position.y = 0.055; scene.add(cup);
  mesh(speck(lathe([[0, 0.02], [0.17, 0.02], [0.18, 0], [0.205, 0], [0.215, 0.03], [0.3, 0.09], [0.42, 0.2], [0.485, 0.34], [0.5, 0.45], [0.497, 0.462]]), 5, 1.4), green, 0, 0, 0, cup);
  mesh(speck(lathe([[0.497, 0.462], [0.487, 0.466], [0.476, 0.455], [0.462, 0.35], [0.4, 0.21], [0.29, 0.11], [0.2, 0.062], [0, 0.055]]), 5, 1.4), milky, 0, 0, 0, cup);
  const ear = new THREE.CatmullRomCurve3([[0.47, 0.37, 0], [0.62, 0.4, 0], [0.72, 0.3, 0], [0.66, 0.16, 0], [0.5, 0.13, 0], [0.38, 0.17, 0]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), handle = mesh(speck(new THREE.TubeGeometry(ear, 60, 0.036, 18), 1.4, 0.3), green, 0, 0, 0, cup); handle.rotation.y = -0.62;
  mesh(speck(lathe([[0, 0.012], [0.2, 0.012], [0.24, 0], [0.3, 0.004], [0.5, 0.032], [0.8, 0.075], [0.826, 0.086], [0.82, 0.095], [0.79, 0.09], [0.5, 0.05], [0.3, 0.03], [0.24, 0.045], [0, 0.045]]), 7, 1.8), green, 0, 0.004, 0);

  /* Coffee. The top follows the level in the cup, and the shader draws the foam. */
  const N = LEAF.length, steps = new Float32Array(N * 4), ways = new Float32Array(N * 2), art = { uStep: { value: steps }, uWay: { value: ways }, uPale: { value: 0 }, uSpin: { value: 0 }, uRing: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const coffee = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.34, clearcoat: 0.35, clearcoatRoughness: 0.2 });
  coffee.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, art); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vTop;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTop = vec2(position.x, -position.z);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vTop; uniform float uPale; uniform vec4 uRing; ${marble(N)}
      float ch(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5); } float cn(vec2 q) { vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(ch(i), ch(i + vec2(1, 0)), f.x), mix(ch(i + vec2(0, 1)), ch(i + vec2(1, 1)), f.x), f.y); }`)
      .replace("#include <color_fragment>", `float r = length(vTop); float m = milk(vTop, max(fwidth(vTop.x) * 1.3, .006)); float swirl = cn(vTop * 5. + cn(vTop * 9.) * 1.6), foam = cn(vTop * 30.) * .5 + cn(vTop * 85.) * .5;
        vec3 crema = mix(vec3(.17, .052, .012), vec3(.42, .17, .045), swirl * .62 + foam * .34); crema = mix(crema, vec3(.46, .20, .065) * (.82 + foam * .32), uPale); crema = mix(crema, vec3(.55, .28, .11), smoothstep(.72, 1., r) * .55);
        vec2 b = vTop * 21.; float pop = smoothstep(.34, .22, length(fract(b) - .5)) * smoothstep(.12, .3, length(fract(b) - .5)) * step(.88, ch(floor(b))) * smoothstep(.45, .95, r) * (1. - m); crema *= 1. - pop * .4;
        vec3 white = vec3(.90, .79, .62) * (.97 + foam * .05); float edge = smoothstep(.02, .5, m) * (1. - smoothstep(.5, .98, m)); diffuseColor.rgb = mix(crema, white, m) * mix(vec3(1.), vec3(.95, .84, .70), edge);
        float wet = 1.;`)
      .replace("#include <normal_fragment_maps>", "float rd = length(vTop - uRing.xy), rip = cos(rd * 46. - uRing.w) * exp(-rd * 6.) * uRing.z; vec2 rn = normalize(vTop - uRing.xy + 1e-4) * rip * .16; normal = normalize(normal + (viewMatrix * vec4(rn.x, 0., -rn.y, 0.)).xyz);");
  };
  const top = mesh(new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2), coffee, 0, 0, 0, cup); top.castShadow = false;

  /* The jug: turned steel with a pinched spout. */
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xd4d6d8, metalness: 1, roughness: 0.2, side: THREE.DoubleSide }), jug = new THREE.Group(), tilt = new THREE.Group(); jug.add(tilt); scene.add(jug);
  const body = lathe([[0, 0], [0.36, 0], [0.4, 0.03], [0.41, 0.16], [0.36, 0.38], [0.29, 0.56], [0.28, 0.68], [0.315, 0.82], [0.325, 0.835], [0.315, 0.84]], 120), bp = body.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), a = Math.atan2(z, -x), up = smooth(0.5, 0.84, y), pinch = Math.exp(-(a * a) / 0.09) * up; bp.setXYZ(i, x - pinch * 0.17, y + pinch * 0.05, z * (1 - Math.exp(-(a * a) / 0.35) * up * 0.32)); }
  body.computeVertexNormals(); mesh(body, steel, 0, 0, 0, tilt);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.29, 0.72, 0], [0.5, 0.76, 0], [0.61, 0.62, 0], [0.58, 0.36, 0], [0.4, 0.2, 0]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), 50, 0.03, 14).scale(1, 1, 0.8), steel, 0, 0, 0, tilt);
  const LIP = new THREE.Vector3(-0.49, 0.885, 0), stuff = new THREE.MeshPhysicalMaterial({ color: 0xfbf3e2, roughness: 0.3, clearcoat: 0.5, emissive: 0xf5e2c4, emissiveIntensity: 0.34 }), SEG = 26, RAD = 14, stream = mesh(new THREE.CylinderGeometry(1, 1, 1, RAD, SEG, true), stuff), sp = stream.geometry.attributes.position as THREE.BufferAttribute; stream.frustumCulled = false;
  const lip = new THREE.Vector3(), drop = new THREE.Vector3(), spot = new THREE.Vector3();

  /* Breakfast. */
  const plate = speck(lathe([[0, 0.012], [0.3, 0.012], [0.34, 0], [0.4, 0.004], [0.56, 0.04], [0.63, 0.062], [0.635, 0.07], [0.62, 0.072], [0.55, 0.055], [0.38, 0.024], [0, 0.024]], 80), 6, 1.4);
  const meals = ([[0, -1.62, -0.62, 0.95, 0.3], [1, -1.28, 0.98, 0.86, -0.4], [5, 1.62, 0.92, 0.94, 0.6], [2, 0.25, -1.62, 0.92, 0.2], [3, 0.12, 1.66, 0.82, 0.9], [4, 1.86, -0.84, 0.88, -0.25]] as const).map(([cell, x, z, s, r], i) => {
    const g = new THREE.Group(); scene.add(g); mesh(plate, i % 2 ? green : milky, 0, 0.004, 0, g);
    const f = new THREE.PlaneGeometry(1, 1, 30, 30), uv = f.attributes.uv as THREE.BufferAttribute, p = f.attributes.position as THREE.BufferAttribute; for (let j = 0; j < p.count; j++) { const q = Math.min(1, Math.hypot(p.getX(j), p.getY(j)) * 2.1); p.setZ(j, 0.13 * Math.sqrt(1 - q * q * 0.98)); uv.setXY(j, ((cell % 3) + uv.getX(j)) / 3, 1 - (Math.floor(cell / 3) + 1 - uv.getY(j)) / 2); } f.computeVertexNormals();
    const food = mesh(f.rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: pastry, alphaTest: 0.5, roughness: 0.75, side: THREE.DoubleSide }), 0, 0.034, 0, g); food.scale.set(s, 1, s); food.rotation.y = r;
    return { g, x, z, i };
  });
  const bean = new THREE.SphereGeometry(1, 28, 20), be = bean.attributes.position as THREE.BufferAttribute; for (let i = 0; i < be.count; i++) { const x = be.getX(i), y = be.getY(i), z = be.getZ(i), cut = Math.exp(-Math.pow((x + Math.sin(z * 3) * 0.08) / 0.1, 2)) * smooth(0.1, 0.7, y) * 0.32; be.setXYZ(i, x * 0.034, (y * (y > 0 ? 0.75 : 1) - cut) * 0.026, z * 0.046); } bean.computeVertexNormals();
  const COUNT = 46, beans = new THREE.InstancedMesh(bean, new THREE.MeshPhysicalMaterial({ color: 0x3f1d0e, roughness: 0.42, clearcoat: 0.3 }), COUNT), q = new THREE.Object3D(), rnd = (n: number) => { const s = Math.sin(n * 91.3 + 4.7) * 43758.5; return s - Math.floor(s); }; beans.castShadow = beans.receiveShadow = true; scene.add(beans);
  for (let i = 0; i < COUNT; i++) { const a = -0.3 + rnd(i) * 1.5, r = 0.98 + Math.pow(rnd(i + 60), 1.6) * 0.75; q.position.set(-Math.cos(a) * r, 0.02, Math.sin(a) * r); q.rotation.set(rnd(i + 7) * 0.7, rnd(i + 8) * 6.3, rnd(i + 9) > 0.7 ? 3 : rnd(i + 9) * 0.6); q.updateMatrix(); beans.setMatrixAt(i, q.matrix); }

  /* Morning light through a window with a plant in front of it. Both stay out of the picture. */
  const sun = new THREE.DirectionalLight(0xffdcae, 6.4); sun.position.set(-4.2, 5.2, -2.6); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 14 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.008; sun.shadow.radius = 5; scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xffe9d2, 0x5b2320, 0.75));
  const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }), frame = new THREE.Group(); frame.position.copy(sun.position).multiplyScalar(0.72); frame.lookAt(0, 0, 0); scene.add(frame);
  for (const x of [-2.6, -0.95, 0.7, 2.35]) mesh(new THREE.PlaneGeometry(0.13, 9), ghost, x, 0, 0, frame); for (const y of [-1.9, 0.62, 2.9]) mesh(new THREE.PlaneGeometry(9, 0.11), ghost, 0, y, 0, frame);
  const leafy = new THREE.Group(); leafy.position.z = 0.4; frame.add(leafy); const blade = new THREE.Shape(); blade.moveTo(0, 0); blade.quadraticCurveTo(0.13, 0.22, 0, 0.56); blade.quadraticCurveTo(-0.13, 0.22, 0, 0);
  const twig = new THREE.InstancedMesh(new THREE.ShapeGeometry(blade, 8), ghost, 54); twig.castShadow = true; twig.frustumCulled = false; leafy.add(twig); for (let i = 0; i < 54; i++) { const b = i % 6, u = Math.floor(i / 6) / 9; q.position.set(1.5 + b * 0.24 - u * (1.5 - b * 0.12), -2.4 + u * (2.3 + b * 0.3), 0); q.rotation.set(0, rnd(i) * 1.2 - 0.6, (i % 2 ? 1 : -1) * (0.7 + rnd(i + 5) * 0.5) + 0.4); q.scale.setScalar(0.75 + rnd(i + 2) * 0.5); q.updateMatrix(); twig.setMatrixAt(i, q.matrix); }

  const steam = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 }, uOn: { value: 0 } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: `varying vec2 vUv; uniform float uTime, uOn; float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    void main() { vec2 p = vUv; float t = uTime * .32; p.x += (n(vec2(p.y * 2.6 - t * 1.6, t * .4)) - .5) * .5 * p.y; float d = n(vec2(p.x * 5., p.y * 2.4 - t * 2.2)) * .6 + n(vec2(p.x * 11., p.y * 5. - t * 3.4)) * .4; d = smoothstep(.42, .85, d) * smoothstep(0., .14, p.y) * smoothstep(1., .35, p.y) * smoothstep(.5, .12, abs(p.x - .5)); gl_FragColor = vec4(1., .95, .88, d * .34 * uOn); }` });
  const puff = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.35).translate(0, 0.67, 0), steam); puff.position.set(0, 0.45, 0); scene.add(puff);

  const beats = createBeats(screen), aim = new THREE.Vector3();
  //  time, camera x, y, z, look x, y, z, blur
  const shots = [
    [0, -1.15, 1.45, 3.35, 0, 0.36, 0, 0.012], [0.09, -1.0, 1.4, 3.15, 0, 0.36, 0, 0.012], [0.2, -1.5, 1.02, 2.65, 0.12, 0.62, 0, 0.012], [0.3, -0.9, 1.35, 2.75, 0.1, 0.5, 0, 0.008], [0.39, 0, 3.05, 1.15, 0.05, 0.42, 0, 0], [0.62, 0, 2.95, 0.82, 0, 0.42, 0, 0], [0.75, 0, 2.6, 0.72, 0, 0.42, 0, 0], [0.92, 0, 7.6, 1.5, 0, 0, 0.02, 0], [1, 0, 7.8, 1.5, 0, 0, 0.02, 0],
  ];
  const path = [1, 2, 3, 4, 5, 6, 7].map((i) => shots.map((s) => [s[0], s[i]] as const));
  stage.resize();

  const reel = createReel({
    track, ease: 170,
    onFrame(r, dt) {
      const { p, still, time } = r, phone = wide < tall, t = clamp((p - 0.38) / 0.3), now = leafAt(t, steps, ways);
      const level = 0.16 + smooth(0.2, 0.38, p) * 0.17 + smooth(0.38, 0.66, p) * 0.085, rr = inside(level) * 0.995; top.position.y = level; top.scale.set(rr, 1, rr);
      art.uPale.value = smooth(0.21, 0.38, p);

      const pouring = smooth(0.195, 0.215, p) * (1 - smooth(0.68, 0.692, p)), near = smooth(0.12, 0.2, p) * (1 - smooth(0.695, 0.77, p)), lean = smooth(0.165, 0.215, p) * (1 - smooth(0.68, 0.73, p));
      if (p < 0.38) { const c = (p - 0.2) * 52; spot.set(Math.sin(c) * 0.13, 0, Math.cos(c) * 0.13); } else spot.set(now.x, 0, -now.y);
      drop.set(spot.x * rr, cup.position.y + level, spot.z * rr);
      const high = keys([[0.2, 0.72], [0.33, 0.6], [0.39, 0.24], [0.62, 0.2], [0.68, 0.34]], p);
      lip.set(drop.x + 0.1, drop.y + high, drop.z - 0.06); tilt.rotation.z = lean * keys([[0.2, 0.98], [0.38, 1.12], [0.66, 1.34]], p); jug.rotation.y = 0.62;
      const off = LIP.clone().applyEuler(tilt.rotation).applyEuler(jug.rotation); jug.position.copy(lip).sub(off).add(aim.set((1 - near) * 3.4, (1 - near) * 0.9, (1 - near) * -1.6)); jug.visible = near > 0.001;

      stream.visible = pouring > 0.01;
      if (stream.visible) { const thick = 0.021 * pouring * (p < 0.38 ? 0.72 : 1.18) * (now.thick < 1 ? 0.5 : 1); for (let j = 0; j <= SEG; j++) { const u = j / SEG, fall = u * u * 0.75 + u * 0.25, cx = lip.x + (drop.x - lip.x) * Math.sqrt(u), cz = lip.z + (drop.z - lip.z) * Math.sqrt(u), cy = lip.y + (drop.y - 0.012 - lip.y) * fall, w = thick * (1.5 - 0.72 * Math.sqrt(u)) * (1 + (still ? 0 : Math.sin(u * 22 - time * 24) * 0.05)) + thick * 0.9 * Math.pow(u, 26); for (let i = 0; i <= RAD; i++) { const a = (i / RAD) * Math.PI * 2; sp.setXYZ(j * (RAD + 1) + i, cx + Math.cos(a) * w, cy, cz + Math.sin(a) * w); } } sp.needsUpdate = true; stream.geometry.computeVertexNormals(); }
      art.uRing.value.set(spot.x, -spot.z, pouring, still ? 0 : time * 16);

      meals.forEach((m) => { const k = 1 - Math.pow(1 - clamp((p - 0.755 - m.i * 0.012) / 0.13), 3), out = 1 + (1 - k) * 2.6; m.g.visible = k > 0.001; m.g.position.set(m.x * out, 0, m.z * out); m.g.rotation.y = (1 - k) * 2.2; });
      leafy.rotation.z = still ? 0 : Math.sin(time * 0.7) * 0.025 + Math.sin(time * 1.7) * 0.01;
      steam.uniforms.uTime.value = time; steam.uniforms.uOn.value = still ? 0.5 : 1 - smooth(0.3, 0.38, p); puff.visible = steam.uniforms.uOn.value > 0.01; puff.position.y = cup.position.y + level;

      const [x, y, z, lx, ly, lz, blur] = path.map((k) => keys(k, p)), far = phone ? keys([[0, 1.25], [0.3, 1.3], [0.4, 1.5], [0.75, 1.55], [0.92, 1.42]], p) : 1;
      aim.set(lx, ly, lz); camera.position.set(lx + (x - lx) * far + r.pointer.x * 0.12, ly + (y - ly) * far - r.pointer.y * 0.06, lz + (z - lz) * far); camera.lookAt(aim); puff.rotation.y = Math.atan2(camera.position.x, camera.position.z);
      const aside = phone ? 0 : keys([[0, 0.18], [0.1, 0.18], [0.2, 0.14], [0.4, 0.17], [0.76, 0.17], [0.92, 0.16]], p);
      camera.setViewOffset(wide, tall, -aside * wide, (phone ? keys([[0, -0.14], [0.76, -0.12], [0.92, -0.13]], p) : 0) * tall, wide, tall);
      look.uFocus.value = camera.position.distanceTo(aim) - 0.25; look.uAperture.value = still ? 0 : blur; look.uHazeStart.value = camera.position.length() + 0.9;
      beats.update(p, still); stage.render(time, dt);
    },
  });
  progress(1);
  return () => { reel.destroy(); beats.destroy(); surfaces.dispose(); stage.dispose(); };
}

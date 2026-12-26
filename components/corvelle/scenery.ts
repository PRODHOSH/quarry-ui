import * as THREE from "three";
import { ASSETS } from "@/lib/corvelle/assets";
import { loadTexture, type Stage } from "@/lib/cinema/stage";

const NOISE = `
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;

/** Sky colours shared by the dome, the haze and the water, so the light always agrees with itself. */
const SKY = `
  uniform float uDawn;
  vec3 skyAt(float y){
    vec3 nightLow = vec3(0.030, 0.062, 0.120), nightHigh = vec3(0.004, 0.009, 0.026);
    vec3 dawnLow = vec3(1.000, 0.470, 0.200), dawnMid = vec3(0.560, 0.330, 0.400), dawnHigh = vec3(0.075, 0.140, 0.290);
    vec3 n = mix(nightLow, nightHigh, smoothstep(0.0, 0.5, y));
    vec3 d = mix(mix(dawnLow, dawnMid, smoothstep(0.0, 0.16, y)), dawnHigh, smoothstep(0.10, 0.62, y));
    return mix(n, d, uDawn);
  }`;

/** The country outside the train: sky, mountains, forest, then open sea. It moves with the clock, not the scroll. */
export async function createScenery(stage: Stage) {
  const [peaks, pines] = await Promise.all([
    loadTexture(`${ASSETS}/peaks.webp`, stage.renderer, THREE.MirroredRepeatWrapping),
    loadTexture(`${ASSETS}/pines.webp`, stage.renderer, THREE.MirroredRepeatWrapping),
  ]);
  peaks.wrapT = pines.wrapT = THREE.ClampToEdgeWrapping;

  const scene = new THREE.Scene();
  const world = new THREE.Group();
  scene.add(world);
  const dawn = { value: 0 }, sea = { value: 0 }, travel = { value: 0 }, time = { value: 0 };

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: { uDawn: dawn, uTime: time },
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `${NOISE} ${SKY} uniform float uTime; varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir);
          vec3 c = skyAt(max(d.y, 0.0));
          vec2 g = vec2(atan(d.x, -d.z) * 150.0, d.y * 170.0);
          float s = hash(floor(g));
          float star = step(0.988, s) * smoothstep(0.42, 0.0, length(fract(g) - 0.5)) * (0.55 + 0.45 * sin(uTime * 1.7 + s * 90.0));
          c += star * vec3(0.75, 0.86, 1.0) * (1.0 - uDawn) * smoothstep(0.02, 0.2, d.y);
          vec3 sun = normalize(vec3(0.05, 0.035, -1.0));
          float k = max(dot(d, sun), 0.0);
          c += uDawn * (vec3(1.0, 0.72, 0.40) * pow(k, 900.0) * 5.0 + vec3(1.0, 0.42, 0.14) * pow(k, 22.0) * 0.75);
          float band = noise(vec2(d.x * 3.0 + uTime * 0.004, d.y * 26.0)) * noise(vec2(d.x * 9.0, d.y * 60.0 + 4.0));
          c += uDawn * band * vec3(0.55, 0.20, 0.16) * smoothstep(0.03, 0.12, d.y) * smoothstep(0.55, 0.15, d.y);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  sky.renderOrder = -1;
  world.add(sky);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400, 1, 1).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: { uDawn: dawn, uSea: sea, uTravel: travel, uTime: time },
      vertexShader: `varying vec3 vP; varying vec3 vView; void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vView = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `${NOISE} ${SKY} uniform float uSea, uTravel, uTime; varying vec3 vP; varying vec3 vView;
        void main(){
          float dist = length(vView);
          vec2 p = vec2(vP.x, vP.z + uTravel);
          float n = noise(p * 0.22) * 0.6 + noise(p * 1.3) * 0.4;
          vec3 snow = mix(vec3(0.055, 0.095, 0.175), vec3(0.62, 0.42, 0.42), uDawn) * (0.55 + n * 0.7);
          vec3 v = normalize(vView);
          vec2 q = p * vec2(0.55, 0.16);
          float a = noise(q + uTime * 0.5) + noise(q * 2.3 - uTime * 0.7) * 0.5 + noise(q * 6.1 + uTime) * 0.22;
          vec3 normal = normalize(vec3((a - 0.86) * 0.34, 1.0, (noise(q * 1.7 - uTime * 0.6) - 0.5) * 0.30));
          vec3 r = reflect(v, normal);
          vec3 water = skyAt(max(r.y, 0.0)) * vec3(0.55, 0.72, 0.86);
          vec3 sun = normalize(vec3(0.05, 0.035, -1.0));
          water += uDawn * vec3(1.0, 0.55, 0.22) * pow(max(dot(r, sun), 0.0), 240.0) * 3.2;
          vec3 c = mix(snow, water, uSea);
          // The line itself: two rails and their sleepers on a low bank.
          float x = abs(vP.x);
          float near = smoothstep(120.0, 6.0, dist);
          float bank = smoothstep(2.5, 1.9, x + noise(p * 2.0) * 0.4);
          c = mix(c, mix(vec3(0.02, 0.026, 0.04), vec3(0.13, 0.075, 0.07), uDawn) * (0.7 + noise(p * 9.0) * 0.7), bank * 0.92);
          float sleeper = smoothstep(0.25, 0.30, abs(fract(p.y / 0.7) - 0.5)) * step(x, 1.35);
          c = mix(c, c * 0.55, sleeper * bank * near);
          float rail = smoothstep(0.07 + dist * 0.0009, 0.03, abs(x - 0.72));
          c += rail * mix(vec3(0.10, 0.15, 0.24), vec3(1.0, 0.52, 0.28), uDawn) * (0.5 + 0.5 * near);
          c = mix(c, skyAt(0.0), smoothstep(40.0, 420.0, dist));
          gl_FragColor = vec4(c, 1.0);
        }`,
    }),
  );
  ground.position.y = -2.7;
  world.add(ground);

  const strip = (map: THREE.Texture, length: number, height: number, tile: number, speed: number, haze: number, sinks: number) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(length, height),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uMap: { value: map }, uDawn: dawn, uSea: sea, uTravel: travel, uTiles: { value: length / tile }, uLen: { value: length }, uSpeed: { value: speed }, uHaze: { value: haze }, uSinks: { value: sinks } },
        vertexShader: `varying vec2 vUv; varying float vD; uniform float uSea, uSinks; void main(){ vUv = uv; vec3 p = position; p.y -= uSea * uSinks; vec4 w = modelMatrix * vec4(p, 1.0); vD = length(w.xyz - cameraPosition); gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: `${SKY} uniform sampler2D uMap; uniform float uTiles, uTravel, uSpeed, uLen, uHaze; varying vec2 vUv; varying float vD;
          void main(){
            float u = vUv.x * uTiles + uTravel * uSpeed * uTiles / uLen;
            vec4 t = texture2D(uMap, vec2(u, vUv.y));
            if (t.a < 0.02) discard;
            vec3 c = t.rgb * mix(vec3(0.62, 0.72, 0.92), vec3(1.55, 0.86, 0.70), uDawn);
            c = mix(c, skyAt(0.02), clamp(uHaze + smoothstep(30.0, 420.0, vD) * mix(0.75, 0.58, uDawn), 0.0, 0.9));
            gl_FragColor = vec4(c, t.a);
          }`,
      }),
    );

  // Far to near, so the transparent edges always blend over what is behind them.
  const range = strip(peaks, 1500, 150, 734, 0, 0.12, 0);
  range.position.set(150, 50, -640);
  let order = 1;
  range.renderOrder = order++;
  world.add(range);
  for (const side of [-1, 1]) {
    const far = strip(peaks, 1400, 84, 411, 0.12 * -side, 0.1, 0);
    far.position.set(side * 260, 30, 0);
    far.rotation.y = (-side * Math.PI) / 2;
    far.renderOrder = order++;
    world.add(far);
  }
  for (const [x, h, haze] of [[34, 21, 0.3], [21, 16, 0.12], [11.5, 12, 0]] as const) for (const side of [-1, 1]) {
    const row = strip(pines, 420, h, h * 3.8, -side, haze, 42);
    row.position.set(side * x, -2.9 + h / 2, -30);
    row.rotation.y = (-side * Math.PI) / 2;
    row.renderOrder = order++;
    world.add(row);
  }

  return {
    scene,
    update(z: number, clock: number, light: number, water: number) {
      world.position.z = -z;
      time.value = clock;
      travel.value = clock * 15;
      dawn.value = light;
      sea.value = water;
    },
  };
}

/** Snow in the station: soft flakes that wrap around the camera. */
export function createSnow() {
  const n = 1400;
  const seed = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) seed[i] = Math.random();
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(seed, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { uTime: { value: 0 }, uFade: { value: 1 }, uSize: { value: 1 } },
    vertexShader: `uniform float uTime, uSize; varying float vA;
      void main(){
        vec3 s = position; vec3 box = vec3(13.0, 8.0, 14.0);
        vec3 p = s * box;
        p.y -= uTime * (0.55 + s.x * 0.5); p.x += sin(uTime * 0.6 + s.z * 30.0) * 0.35 + uTime * 0.18;
        p = mod(p, box) - box * vec3(0.5, 0.45, 1.0);
        vec4 mv = viewMatrix * vec4(p + vec3(0.0, 0.0, cameraPosition.z + 0.4), 1.0);
        gl_Position = projectionMatrix * mv;
        float d = -mv.z;
        gl_PointSize = uSize * (0.016 + 0.022 * s.y) / max(d, 0.35);
        vA = smoothstep(0.35, 1.4, d) * smoothstep(14.0, 5.0, d) * (0.35 + 0.65 * s.z);
      }`,
    fragmentShader: `uniform float uFade; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.86, 0.92, 1.0), smoothstep(0.5, 0.1, r) * vA * uFade); }`,
  });
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(points);
  return { scene, uniforms: m.uniforms };
}

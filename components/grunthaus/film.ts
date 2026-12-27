import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createClearStage, createReflections } from "@/lib/cinema/clear-stage";
import { clamp, createReel, keys, lerp, smooth } from "@/lib/cinema/reel";
import { DROP, LIFT, LOAD, STEP, STOPS } from "@/lib/grunthaus/data";
import { createBarbell } from "./barbell";

const REST = 0.2255; // the bar's height when big plates stand on the floor
const TOP = 0.86; // the bar's height at the top of the lift

/** Chalk: soft puffs that hang in the air. Everything about a puff follows from its seed and the age of the burst. */
function createChalk(count: number) {
  const seed = new Float32Array(count * 4).map(() => Math.random());
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute("seed", new THREE.BufferAttribute(seed, 4));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uAge: { value: 0 }, uTime: { value: 0 }, uSize: { value: 800 }, uFade: { value: 0 } },
    vertexShader: `attribute vec4 seed; uniform float uAge, uTime, uSize; varying float vA;
      void main(){
        float side = seed.w > 0.5 ? 1.0 : -1.0;
        float a = seed.x * 6.283, go = 1.0 - exp(-uAge * (2.2 + seed.y * 2.0));
        vec3 p = vec3(side * 0.82, 0.015, 0.0);
        p += vec3(cos(a) * (0.12 + seed.y * 0.75), seed.z * seed.z * 0.42, sin(a) * (0.12 + seed.y * 0.55)) * go;
        p += vec3(sin(uTime * 0.5 + seed.x * 9.0), cos(uTime * 0.4 + seed.y * 9.0), 0.0) * 0.02 * uAge;
        p.y += uAge * 0.05 * seed.z;
        vec4 v = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * v;
        gl_PointSize = uSize * (0.03 + 0.24 * seed.z * go + 0.04 * uAge) / -v.z;
        vA = (0.26 + 0.5 * seed.y) * smoothstep(0.0, 0.05, uAge);
      }`,
    fragmentShader: `uniform float uFade; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - r), 1.6) * vA * uFade; gl_FragColor = vec4(vec3(1.0, 1.0, 0.97), a); }`,
  });
  const points = new THREE.Points(g, m);
  points.frustumCulled = false;
  points.renderOrder = 5;
  return { points, u: m.uniforms };
}

export async function mountGrunthaus({ canvas, track, screen, progress }: FilmContext) {
  const family = getComputedStyle(screen).getPropertyValue("--font-anybody").trim() || "sans-serif";
  await document.fonts.load(`900 100px ${family}`, "GRUNTHAUS0123456789KG");
  progress(0.3);
  let fit = 1;
  const stage = createClearStage(canvas, {
    fov: 30, shadows: true, exposure: 1.05, tone: THREE.NeutralToneMapping,
    onResize: (w, h) => { fit = Math.max(1, 1.5 / (w / h)); chalk.u.uSize.value = h * Math.min(2, window.devicePixelRatio); },
  });
  const { scene, camera, renderer, small } = stage;
  scene.environment = createReflections(renderer, [
    { at: [-6, 7, 6], size: [5, 5], power: 9 }, { at: [8, 3, 2], size: [2, 8], power: 4 }, { at: [0, 9, -4], size: [12, 2], power: 5 }, { at: [0, -6, 0], size: [16, 16], power: 0.9, color: 0xdff42e },
  ], 0x8d9a22, 0.55);
  scene.environmentIntensity = 0.75;

  const sun = new THREE.DirectionalLight(0xffffff, 3.1);
  sun.position.set(-1.7, 3.1, 3);
  sun.target.position.set(0, 0.3, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -1.9;
  sun.shadow.camera.right = sun.shadow.camera.top = 1.9;
  sun.shadow.camera.far = 9;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.004;
  sun.shadow.radius = 2.5;
  scene.add(sun, sun.target);

  // Nothing is drawn for the wall and floor, only the shadows that fall on them. The page itself is the wall.
  const shade = new THREE.ShadowMaterial({ color: 0x1c2200, opacity: 0.34 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), shade);
  wall.position.set(0, 4, -0.95);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), shade.clone());
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 2.05;
  wall.receiveShadow = floor.receiveShadow = true;
  scene.add(wall, floor);

  const bar = createBarbell(family);
  scene.add(bar.root);
  const rubber = new THREE.MeshStandardMaterial({ color: 0xc8281a, roughness: 0.75 });
  const blocks = [-0.5, 0.5].map((x) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.13, REST - 0.015, 0.3), rubber);
    b.position.set(x, (REST - 0.015) / 2, 0);
    b.castShadow = b.receiveShadow = true;
    scene.add(b);
    return b;
  });
  const chalk = createChalk(small ? 240 : 520);
  scene.add(chalk.points);
  progress(0.8);

  const number = screen.querySelector<HTMLElement>("[data-number]")!;
  const digits = number.querySelector<HTMLElement>("[data-digits]")!;
  let shown = "";
  const beats = createBeats(screen);
  const look = new THREE.Vector3();
  stage.resize();

  // [film time, x, y, z of the camera, x and y it looks at]
  const last = LOAD + STEP * 4;
  const shots = [
    [0, 1.62, 0.44, 1.32, 0.2, 0.08], [LOAD, 1.62, 0.6, 1.32, 0.56, 0.2],
    [LOAD + STEP, 1.95, 0.42, 1.25, 0.72, 0.25], [LOAD + STEP * 2, 1.85, 0.72, 1.45, 0.74, 0.24],
    [LOAD + STEP * 3, 2.1, 0.34, 1.05, 0.72, 0.25], [last, 1.7, 0.5, 1.75, 0.6, 0.27],
    [LIFT, 0, 0.46, 3.5, 0, 0.16], [LIFT + 0.12, 0, 0.4, 3.5, 0, 0.5], [DROP, 0, 0.5, 3.6, 0, 0.5],
    [DROP + 0.05, 0, 0.5, 3.3, 0, 0.3], [1, -1.5, 0.5, 1.9, -0.18, -0.04],
  ];
  const curve = (n: number) => shots.map((s) => [s[0], s[n]] as const);
  const [cx, cy, cz, lx, ly] = [1, 2, 3, 4, 5].map(curve);

  let burst = 0;
  const reel = createReel({
    track, ease: 120,
    onFrame(r, dt) {
      const { p, time, still } = r;

      // Plates run in from the end of the sleeve, hit home, and turn a little as they go.
      let weight: number = STOPS[0].kg;
      for (let i = 0; i < bar.plates.length; i++) {
        const from = LOAD + STEP * i + 0.012;
        const t = smooth(from, from + 0.05, p);
        const slam = t * t;
        bar.load(i, slam, (1 - slam) * -2.6 + i * 0.7);
        weight = lerp(weight, STOPS[i + 1].kg, smooth(from + 0.034, from + 0.058, p));
      }
      const heavy = clamp((weight - 20) / 140);

      // The pull: first the bar bends, then the plates leave the floor.
      const pull = keys([[LIFT, 0], [LIFT + 0.035, 0.045], [LIFT + 0.075, 0.09], [LIFT + 0.14, TOP - REST], [DROP, TOP - REST]], p);
      let up = pull;
      let hit = 0;
      if (p > DROP) {
        const s = (p - DROP) / 0.022;
        if (s < 1) up = (TOP - REST) * (1 - s * s);
        else {
          const b = s - 1;
          up = b < 1 ? 0.11 * 4 * b * (1 - b) : b < 1.6 ? 0.03 * 4 * ((b - 1) / 0.6) * (1 - (b - 1) / 0.6) : 0;
          hit = Math.exp(-b * 1.7);
        }
      }
      const strain = still ? 0 : smooth(LIFT + 0.01, LIFT + 0.06, p) * (p < DROP ? 1 : 0);
      const shake = strain * (Math.sin(time * 41) + Math.sin(time * 57)) * 0.0011;
      const bend = p < DROP ? Math.min(pull, 0.055 * heavy) : 0.055 * hit * Math.cos((p - DROP) * 900) * (up < 0.2 ? 1 : 0.2);
      bar.bend(bend + shake * 2);
      bar.root.position.y = REST + up + shake;
      bar.root.rotation.z = strain * Math.sin(time * 2.1) * 0.006;
      // Blocks are only needed while the bar has no big plates.
      const gone = smooth(LOAD + 0.05, LOAD + 0.075, p);
      blocks.forEach((b) => { b.visible = gone < 1; b.position.z = -gone * 0.9; b.scale.setScalar(Math.max(0.001, 1 - gone)); });

      const kick = still ? 0 : hit * 0.018;
      const far = lerp(1, fit, smooth(last, LIFT, p) * 0.72 + 0.28);
      look.set(keys(lx, p), keys(ly, p), 0);
      camera.position.set(keys(cx, p) + r.pointer.x * 0.09 + Math.sin(time * 63) * kick, keys(cy, p) - r.pointer.y * 0.05 + Math.cos(time * 71) * kick, keys(cz, p));
      camera.position.sub(look).multiplyScalar(far).add(look);
      camera.lookAt(look);

      const age = Math.max(0, (p - DROP - 0.022) / 0.05);
      burst = age > 0 ? burst + (still ? 0 : dt) : 0;
      chalk.u.uAge.value = age + Math.min(burst * 0.35, 1.2);
      chalk.u.uTime.value = still ? 0 : time;
      chalk.u.uFade.value = age > 0 ? 1 - smooth(1.4, 3.6, age) * 0.75 : 0;

      // The heavier the bar, the wider the number. The drop flattens it.
      const text = String(Math.round(weight));
      if (text !== shown) { digits.textContent = text; shown = text; }
      number.style.setProperty("--wide", (50 + heavy * 92 + hit * 8).toFixed(1));
      number.style.transform = `translate3d(${(-r.pointer.x * 10).toFixed(1)}px, ${(up * -34 + hit * 26).toFixed(1)}px, 0) scaleY(${(1 - hit * 0.16).toFixed(3)})`;
      beats.update(p, still);
      stage.render(dt);
    },
  });
  progress(1);
  return () => { reel.destroy(); beats.destroy(); stage.dispose(); };
}

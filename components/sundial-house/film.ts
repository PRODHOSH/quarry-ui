import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createClearStage, createReflections } from "@/lib/cinema/clear-stage";
import { clamp, createReel, keys, smooth } from "@/lib/cinema/reel";
import { clock, HOURS } from "@/lib/sundial-house/data";
import { createModel } from "./model";

const R = 9.6; // radius of the brass wire the sun runs along

/** Colours through the day: hour, sunlight, light from the sky, the page behind the model. */
const DAY = [
  [6.4, 0xff9a6b, 0xb9b6cf, 0xe8c6b6], [8, 0xffcf9a, 0xc9d2de, 0xe6d9c4], [12, 0xfff3df, 0xdfe8ea, 0xd6dfcf], [16, 0xffe2b2, 0xd6dad2, 0xe2dcbf],
  [18.6, 0xff9d52, 0xc3a9b4, 0xf0b382], [20, 0xff6a3a, 0x8d86a8, 0xc77f78], [21, 0x5a6fa8, 0x4a5a78, 0x35474f], [22.5, 0x5470b0, 0x34455c, 0x16302b],
] as const;
const mixA = new THREE.Color(), mixB = new THREE.Color();
function at(h: number, n: 1 | 2 | 3, out: THREE.Color) {
  let i = 1;
  while (i < DAY.length - 1 && h > DAY[i][0]) i++;
  const a = DAY[i - 1], b = DAY[i];
  return out.copy(mixA.setHex(a[n])).lerp(mixB.setHex(b[n]), clamp((h - a[0]) / (b[0] - a[0])));
}

export async function mountSundialHouse({ canvas, track, screen, progress }: FilmContext) {
  let fit = 1, wide = 1, tall = 1;
  const stage = createClearStage(canvas, { fov: 24, shadows: true, far: 90, tone: THREE.NeutralToneMapping, exposure: 1.02, onResize: (w, h) => { fit = Math.max(1, 1.42 / (w / h)); wide = w; tall = h; } });
  const { scene, camera, renderer, small } = stage;
  progress(0.2);
  await new Promise(requestAnimationFrame);
  const model = createModel(small);
  scene.add(model.root);
  scene.environment = createReflections(renderer, [{ at: [-6, 8, 6], size: [8, 8], power: 5 }, { at: [8, 3, -4], size: [3, 9], power: 3 }], 0x98a090, 0.6);
  scene.environmentIntensity = 0;
  progress(0.7);

  // The brass wire and the little sun that slides along it. This is also the real light.
  const brass = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.28, envMapIntensity: 1 });
  brass.envMap = scene.environment;
  const wire = new THREE.Mesh(new THREE.TorusGeometry(R, 0.028, 10, 160, Math.PI), brass);
  wire.position.set(0, -0.3, 2.2);
  wire.castShadow = false;
  const feet = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.1, 24), brass); m.position.set(s * R, -0.35, 2.2); return m; });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.36, 40, 24), new THREE.MeshStandardMaterial({ color: 0xe8b04a, metalness: 0.9, roughness: 0.22, emissive: 0xffa23a, emissiveIntensity: 1, envMap: scene.environment }));
  scene.add(wire, ball, ...feet);
  // Small marks for the hours, like on a real sundial.
  const mark = new THREE.BoxGeometry(0.03, 0.22, 0.03);
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI, m = new THREE.Mesh(mark, brass);
    m.position.set(Math.cos(a) * R, -0.3 + Math.sin(a) * R, 2.2);
    m.rotation.z = a - Math.PI / 2;
    m.scale.y = i % 7 === 0 ? 1.7 : 1;
    scene.add(m);
  }

  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1536 : 3072, small ? 1536 : 3072);
  Object.assign(sun.shadow.camera, { left: -10.5, right: 10.5, top: 10.5, bottom: -9, near: 1, far: 42 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.018;
  sun.shadow.radius = 3;
  sun.target.position.set(0, 1.5, 0);
  const sky = new THREE.HemisphereLight(0xffffff, 0xb9ad93, 1);
  scene.add(sun, sun.target, sky);
  // What the board casts on the page.
  const page = new THREE.Mesh(new THREE.PlaneGeometry(70, 50), new THREE.ShadowMaterial({ color: 0x1d2a24, opacity: 0.22 }));
  page.rotation.x = -Math.PI / 2;
  page.position.y = -0.63;
  page.receiveShadow = true;
  scene.add(page);

  const site = screen.closest<HTMLElement>("[data-site]") ?? screen;
  const hand = screen.querySelector<HTMLElement>("[data-clock]")!;
  const beats = createBeats(screen);
  const look = new THREE.Vector3();
  const back = new THREE.Color();
  let said = "";
  let night: boolean | null = null;
  stage.resize();

  //            turn (degrees), height, distance, look at x, look at y
  const shots = [
    [0, 26, 5.2, 27, 0, 3.9], [0.1, 30, 6.4, 26, 0, 3.2], [0.27, 58, 7.5, 21, 0.6, 2.7], [0.36, 40, 15, 23, 0, 3.6], [0.47, 8, 20, 17, 0, 2.6], [0.58, -10, 19, 16.5, -0.4, 2.6],
    [0.7, -40, 7, 22, 0, 2.6], [0.8, -34, 4.4, 21, 0, 2.7], [0.91, -8, 3.6, 23, 0, 3.1], [1, 6, 4.4, 26, 0, 3.6],
  ];
  const [turn, high, dist, lx, ly] = [1, 2, 3, 4, 5].map((n) => shots.map((s) => [s[0], s[n]] as const));

  const reel = createReel({
    track, ease: 150,
    onFrame(r, dt) {
      const { p, still } = r;
      const h = keys(HOURS, p);
      const a = clamp((h - 5.9) / 14.6) * Math.PI;
      const low = smooth(20.1, 21, h);
      const x = Math.cos(a) * R, y = Math.sin(a) * R - 0.3;
      ball.position.set(x, y, 2.2);
      const m = ball.material;
      m.emissiveIntensity = 2.2 * (1 - low);
      sun.position.set(x, Math.max(0.9, y) + low * 9, 6 - low * 2);
      at(h, 1, sun.color);
      at(h, 2, sky.color);
      sun.intensity = keys([[6, 2.2], [7.5, 3.5], [12, 3.9], [18, 3.6], [20, 1.9], [20.8, 0.5], [23, 0.8]], h);
      sky.intensity = keys([[6, 1.5], [9, 1.65], [12, 1.7], [18, 1.45], [20.4, 1.0], [22, 0.95]], h);
      for (const g of model.glow) g.m.emissiveIntensity = smooth(g.from, g.from + 0.25, h) * 1.5;
      model.open(smooth(0.34, 0.45, p) * (1 - smooth(0.61, 0.7, p)));

      at(h, 3, back);
      site.style.setProperty("--sky", `#${back.getHexString()}`);
      const dark = h > 20.55 && track.getBoundingClientRect().bottom > 60;
      if (dark !== night) { night = dark; site.dataset.night = String(dark); }
      const now = clock(h);
      if (now !== said) { said = now; hand.textContent = now; }

      const t = ((keys(turn, p) + r.pointer.x * 3) * Math.PI) / 180;
      look.set(keys(lx, p), keys(ly, p), 0);
      const far = keys(dist, p) * (1 + (fit - 1) * 0.86);
      const up = keys(high, p) - r.pointer.y * 0.5;
      const flat = Math.sqrt(Math.max(1, keys(dist, p) ** 2 - up * up * 0.5));
      camera.position.set(Math.sin(t) * flat, up, Math.cos(t) * flat).multiplyScalar(far / keys(dist, p));
      camera.position.x += look.x;
      camera.lookAt(look);
      // Slide the picture away from the words: to the right on wide screens, down on phones.
      const aside = wide > tall ? keys([[0, 0.19], [0.3, 0.2], [0.36, 0.06], [0.42, 0.06], [0.48, 0.24], [0.58, 0.24], [0.66, 0.05], [0.73, 0.25], [0.8, 0.25], [0.86, 0.12], [0.93, 0.2], [1, 0.2]], p) : 0;
      const down = wide > tall ? 0 : keys([[0, 0.13], [0.34, 0.13], [0.44, -0.08], [0.6, -0.08], [0.7, 0.13], [1, 0.13]], p);
      camera.setViewOffset(wide, tall, -aside * wide, -down * tall, wide, tall);
      beats.update(p, still);
      stage.render(dt);
    },
  });
  progress(1);
  return () => { reel.destroy(); beats.destroy(); stage.dispose(); };
}

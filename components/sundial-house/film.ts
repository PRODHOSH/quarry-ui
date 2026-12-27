import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createRealStage } from "@/lib/cinema/real-stage";
import { createReel, keys, smooth } from "@/lib/cinema/reel";
import { createSky } from "@/lib/cinema/sky";
import { clock, HOURS } from "@/lib/sundial-house/data";
import { createModel } from "./model";

/** Where the sun stands by the hour: compass in degrees north of east, and height above the horizon. */
const WAY = [[6.2, 56], [6.9, 50], [7.6, 5], [9, -44], [12.5, -84], [16, -135], [18, -178], [19.1, -207], [20.4, -214]] as const;
const UP = [[6, 4], [6.4, 8], [7, 12], [9, 27], [12.5, 57], [16, 38], [19.1, 9], [20.2, 1], [21, -9], [22.5, -14]] as const;

export async function mountSundialHouse({ canvas, track, screen, progress }: FilmContext) {
  let fit = 1, wide = 1, tall = 1;
  const stage = createRealStage(canvas, { fov: 30, near: 0.5, far: 160, exposure: 0.62, ao: { radius: 0.55, strength: 0.85 }, bloom: { strength: 0.16, radius: 0.7, threshold: 1.4 }, vignette: 0.3, grain: 0.02, onResize: (w, h) => { fit = Math.max(1, 1.35 / (w / h)); wide = w; tall = h; } });
  const { scene, camera, renderer, small, look } = stage;
  progress(0.15);
  await new Promise(requestAnimationFrame);
  const time = { value: 0 }, hour = { value: 7 };
  const model = createModel(renderer, small, time, hour);
  scene.add(model.root);
  progress(0.6);
  await new Promise(requestAnimationFrame);
  const sky = createSky(renderer, { small, cover: 0.46, ground: 0x5d5a44 });
  scene.add(sky.dome);

  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 12, bottom: -11, near: 1, far: 60 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 2.2;
  sun.target.position.set(0, 1.6, 0.6);
  scene.add(sun, sun.target);
  const street = model.lamps.map((l) => { const p = new THREE.PointLight(0xffa24a, 0, 9, 1.7); p.position.copy(l); scene.add(p); return p; });

  const hand = screen.querySelector<HTMLElement>("[data-clock]")!;
  const beats = createBeats(screen);
  const dir = new THREE.Vector3(), aim = new THREE.Vector3(), moon = new THREE.Vector3(-0.45, 0.62, 0.64).normalize();
  let said = "";
  look.uShade.value.setRGB(0.985, 1, 1.03);
  stage.resize();

  //  time, turn (degrees), height, distance, look at x, look at y, how much the camera tilts (0 keeps walls upright)
  const shots = [
    [0, -49, 0.95, 20.5, 0, 3.1, 0], [0.09, -45, 1.1, 19.4, 0, 3.1, 0], [0.19, 22, 1.5, 17.6, 0.3, 3.05, 0.05], [0.29, 33, 2.1, 16.6, 0.3, 3.05, 0.1], [0.37, 26, 9.5, 16.5, 0, 3.4, 1],
    [0.47, 7, 13.8, 10.8, 0, 2.5, 1], [0.58, -9, 13.2, 10.6, -0.3, 2.5, 1], [0.68, 30, 3.4, 18, 0, 2.9, 0.4], [0.76, 47, 1.15, 19, 0, 3.0, 0], [0.83, 43, 1.05, 18.2, 0, 3.0, 0], [0.92, 10, 0.95, 18, 0, 3.0, 0], [1, 3, 0.9, 16.6, 0, 2.95, 0],
  ];
  const [turn, high, dist, lx, ly, tilt] = [1, 2, 3, 4, 5, 6].map((n) => shots.map((s) => [s[0], s[n]] as const));

  const reel = createReel({
    track, ease: 160,
    onFrame(r, dt) {
      const { p, still } = r;
      const h = keys(HOURS, p);
      hour.value = h;
      time.value = r.time;
      // The sun rises behind the house on the right, crosses in front of it and sets behind it on the left.
      const way = (keys(WAY, h) * Math.PI) / 180, up = (keys(UP, h) * Math.PI) / 180;
      dir.set(Math.cos(way) * Math.cos(up), Math.sin(up), -Math.sin(way) * Math.cos(up));
      sky.update(dir);
      scene.environment = sky.environment;
      const night = smooth(20.35, 21.1, h);
      const from = night > 0.5 ? moon : dir;
      sun.position.copy(from).multiplyScalar(30).add(sun.target.position);
      sun.color.copy(sky.light);
      sun.intensity = sky.power * (night > 0.5 ? smooth(0.5, 1, night) * 1.5 : smooth(0.0, 0.05, dir.y)) * 0.92;
      scene.environmentIntensity = keys([[6, 1.15], [9, 0.95], [19, 0.95], [21, 1.5], [23, 1.7]], h);
      look.uExposure.value = keys([[6, 1.55], [7.2, 1.35], [9, 1.2], [12, 1.05], [17, 1.1], [19.4, 1.3], [20.6, 1.7], [22, 2.3]], h);
      look.uHaze.value.copy(sky.haze);
      look.uHazeAmount.value = keys([[6, 0.022], [9, 0.007], [18, 0.008], [20, 0.014], [22, 0.012]], h);
      look.uHazeStart.value = keys(dist, p) * (1 + (fit - 1) * 0.8) + 1;
      for (const w of model.windows) (w.material as THREE.ShaderMaterial).uniforms.uDay.value.copy(sky.uniforms.uLow.value).multiplyScalar(1.1);
      const lamp = smooth(20.1, 20.5, h);
      for (const s of street) s.intensity = lamp * 5;
      for (const b of model.bulbs) (b.material as THREE.MeshStandardMaterial).emissiveIntensity = lamp * 9;
      model.open(smooth(0.33, 0.44, p) * (1 - smooth(0.61, 0.69, p)));

      const now = clock(h);
      if (now !== said) { said = now; hand.textContent = now; }

      const t = ((keys(turn, p) + r.pointer.x * 1.6) * Math.PI) / 180, far = keys(dist, p) * (1 + (fit - 1) * 0.8), lean = keys(tilt, p), y = keys(high, p) * (1 + (fit - 1) * 0.75 * lean) - r.pointer.y * 0.18;
      camera.position.set(Math.sin(t) * far + keys(lx, p), y, Math.cos(t) * far);
      const goal = keys(ly, p);
      aim.set(keys(lx, p), THREE.MathUtils.lerp(y, goal, lean), 0);
      camera.lookAt(aim);
      // Shift the lens instead of tilting it, as an architecture photographer would, so the walls stay upright.
      const shift = ((goal - aim.y) / far / Math.tan((camera.fov * Math.PI) / 360)) * 0.5;
      const aside = wide > tall ? keys([[0, 0.17], [0.29, 0.18], [0.37, 0.05], [0.43, 0.05], [0.48, 0.2], [0.58, 0.2], [0.67, 0.08], [0.76, 0.18], [0.83, 0.18], [0.93, 0.19], [1, 0.19]], p) : 0;
      const down = wide > tall ? 0.03 : keys([[0, 0.16], [0.32, 0.16], [0.44, -0.08], [0.6, -0.08], [0.7, 0.16], [1, 0.16]], p);
      camera.setViewOffset(wide, tall, -aside * wide, -(shift + down) * tall, wide, tall);
      beats.update(p, still);
      stage.render(r.time, dt, dir, still ? 0 : keys([[6, 0.5], [8, 0.34], [10, 0], [17, 0], [19, 0.5], [20.2, 0.3], [20.5, 0]], h));
    },
  });
  progress(1);
  return () => { reel.destroy(); beats.destroy(); sky.dispose(); model.dispose(); stage.dispose(); };
}

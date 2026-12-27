import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createRealStage } from "@/lib/cinema/real-stage";
import { createReel, keys, smooth } from "@/lib/cinema/reel";
import { createSky } from "@/lib/cinema/sky";
import { clock, HOURS } from "@/lib/halfpast/data";
import { createFireworks, createParty } from "./party";

/** Where the sun stands, in degrees: compass direction and height. It sets behind the trees on the left. */
const WAY = [[17, 28], [18, 62], [18.8, 108], [19.6, 128], [22.5, 140]] as const, UP = [[17, 24], [18, 15], [18.8, 7.5], [19.6, 1.6], [20.3, -4], [21.5, -11], [22.5, -14]] as const;

export async function mountHalfpast({ canvas, track, screen, progress }: FilmContext) {
  let wide = 1, tall = 1;
  const stage = createRealStage(canvas, { fov: 34, near: 0.1, far: 170, exposure: 1, ao: { radius: 0.4, strength: 0.85 }, bloom: { strength: 0.3, radius: 0.75, threshold: 1.1 }, vignette: 0.28, grain: 0.02, onResize: (w, h) => { wide = w; tall = h; } });
  const { scene, camera, renderer, small, look } = stage;
  look.uBlur.value = 0.3; look.uColour.value = 1.16;
  progress(0.2); await new Promise(requestAnimationFrame);
  const party = createParty(renderer, small); scene.add(party.root);
  progress(0.7); await new Promise(requestAnimationFrame);
  const sky = createSky(renderer, { small, cover: 0.42, ground: 0x6d5d45 }); scene.add(sky.dome);
  const show = createFireworks(small); scene.add(show.points, show.flash);

  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 2048 : 4096);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 13, bottom: -13, near: 1, far: 70 }); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; scene.add(sun, sun.target);
  const lamps = [[-2.5, 3.1, 0.2], [2.5, 3.1, 0.2], [-5, 3, 6], [5, 3, 6]].map(([x, y, z], i) => { const l = new THREE.PointLight(0xffa148, 0, i < 2 ? 9 : 11, 1.5); l.position.set(x, y, z); scene.add(l); return l; });
  if (!small) { lamps[1].castShadow = true; lamps[1].shadow.mapSize.setScalar(1024); lamps[1].shadow.bias = -0.004; lamps[1].shadow.radius = 6; }

  const beats = createBeats(screen), hand = screen.querySelector<HTMLElement>("[data-clock]"), dir = new THREE.Vector3(), moon = new THREE.Vector3(0.5, 0.72, 0.48).normalize(), aim = new THREE.Vector3(); let said = "";
  //  time, camera x, y, z, look x, y, z, blur
  const shots = [
    [0, 6.4, 1.5, 14.2, 0, 2.1, 0, 0], [0.09, 5.4, 1.5, 13.8, 0, 2.1, 0, 0], [0.22, -0.5, 1.9, 14, 0, 2.2, 0, 0], [0.34, -5.6, 2, 10.6, -0.3, 1.9, 0, 0], [0.42, -7.2, 1.75, 4.4, 0, 1.1, 0, 0], [0.485, -5.0, 1.42, 1.72, 0, 0.84, 1.32, 0.012], [0.57, -2.3, 1.3, 1.62, 4, 0.82, 1.3, 0.012],
    [0.645, 6.4, 1.6, 6.4, 0.6, 1.8, 0, 0], [0.75, 6.8, 1.7, 12.6, 0, 2.6, 0, 0], [0.87, 0.8, 1.5, 18.6, 0, 5.4, 0, 0], [1, -1, 1.5, 19.2, 0, 5.6, 0, 0],
  ];
  const path = [1, 2, 3, 4, 5, 6, 7].map((i) => shots.map((s) => [s[0], s[i]] as const));
  stage.resize();

  const reel = createReel({
    track, ease: 175,
    onFrame(r, dt) {
      const { p, still, time } = r, phone = wide < tall, h = keys(HOURS, p), a = (keys(WAY, h) * Math.PI) / 180, e = (keys(UP, h) * Math.PI) / 180;
      dir.set(Math.cos(a) * Math.cos(e), Math.sin(e), h < 18.5 ? Math.sin(a) * Math.cos(e) * 0.55 : -Math.sin(a - 1.2) * Math.cos(e) * 0.7).normalize();
      sky.update(dir); scene.environment = sky.environment;
      const night = smooth(19.9, 21, h), from = night > 0.5 ? moon : dir;
      sun.position.copy(from).multiplyScalar(32); sun.color.copy(sky.light); sun.intensity = sky.power * (night > 0.5 ? smooth(0.5, 1, night) * 1.4 : smooth(-0.01, 0.05, dir.y)) * 0.95;
      scene.environmentIntensity = keys([[17, 1], [19, 1.05], [20.4, 1.5], [22, 1.9]], h);
      look.uExposure.value = keys([[17, 1.6], [18.5, 1.65], [19.6, 1.6], [20.4, 1.75], [22, 1.9]], h);
      look.uHaze.value.copy(sky.haze); look.uHazeAmount.value = keys([[17, 0.008], [19.5, 0.012], [22, 0.007]], h); look.uHazeStart.value = 12;

      const on = smooth(0.6, 0.7, p);
      party.update(smooth(0.13, 0.31, p), keys([[0.3, 0], [0.52, 1]], p), on, time, still);
      const flick = still ? 1 : 1 + Math.sin(time * 9) * 0.02;
      lamps.forEach((l, i) => { l.intensity = on * (i < 2 ? 9 : 6) * flick; });
      const boom = smooth(0.8, 0.86, p); show.update(boom, still ? 2.2 : time); show.uniforms.uPx.value = tall / 460;

      const now = clock(h); if (hand && now !== said) { said = now; hand.textContent = now; }
      const [x, y, z, lx, ly, lz, blur] = path.map((k) => keys(k, p)), far = phone ? keys([[0, 1.25], [0.22, 1.75], [0.32, 1.7], [0.37, 1.3], [0.45, 1], [0.57, 1], [0.66, 1.35], [1, 1.12]], p) : 1;
      aim.set(phone ? lx * 0.7 : lx, ly, lz); camera.position.set(aim.x + (x - aim.x) * far + r.pointer.x * 0.22, Math.max(0.5, y - r.pointer.y * 0.1), aim.z + (z - aim.z) * far); camera.lookAt(aim);
      const aside = phone ? 0 : keys([[0, 0.12], [0.3, 0.12], [0.45, 0.08], [0.57, 0.06], [0.7, 0.12], [0.87, 0.08]], p);
      camera.setViewOffset(wide, tall, -aside * wide, (phone ? keys([[0, 0.1], [0.75, 0.12], [0.88, 0.02]], p) : 0) * tall, wide, tall);
      look.uFocus.value = keys([[0.4, 7], [0.48, 1.9], [0.57, 1.8]], p); look.uAperture.value = still ? 0 : blur;
      beats.update(p, still);
      stage.render(time, dt, dir, still ? 0 : keys([[17, 0.35], [18.6, 0.5], [19.5, 0.5], [19.9, 0]], h));
    },
  });
  progress(1);
  return () => { reel.destroy(); beats.destroy(); sky.dispose(); party.dispose(); stage.dispose(); };
}

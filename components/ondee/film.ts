import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createDepthWalk, type DepthWalk, type Plate } from "@/lib/cinema/depth-walk";
import { createReel, lerp, smooth, windowed } from "@/lib/cinema/reel";
import { createStage } from "@/lib/cinema/stage";
import { ASSETS } from "@/lib/ondee/assets";
import { createHair, type Look } from "./hair";

const ROOM: Plate[] = [{ image: `${ASSETS}/room.webp`, depth: `${ASSETS}/room.bin`, scale: 0.3168, horizon: 0.5 }];

const LOOKS: Look[] = [
  { wave: 0.12, curl: 0, root: "#2a0b07", tip: "#7d2a17", shine: "#ffc9a6" },
  { wave: 0.55, curl: 0, root: "#6d1d08", tip: "#d9662a", shine: "#ffd0a0" },
  { wave: 1.1, curl: 0, root: "#8f5a2c", tip: "#f0bf83", shine: "#ffe9cf" },
  { wave: 0.1, curl: 1, root: "#1d0c08", tip: "#5a2c1b", shine: "#ffd2b0" },
];
/** Film times between which each look turns into the next. */
const CHANGE = [[0.13, 0.27], [0.36, 0.5], [0.58, 0.71]] as const;
const PART = [0.79, 0.93] as const;

export async function mountOndee({ canvas, track, screen, progress }: FilmContext) {
  const set: { walk?: DepthWalk } = {};
  let parting = false;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const hair = createHair(small ? 8000 : 20000, small ? 48 : 52);
  const scene = new THREE.Scene();
  scene.add(hair.mesh);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);

  const stage = createStage(canvas, {
    background: 0x140605, bloom: { strength: 0.16, radius: 0.8, threshold: 0.8 }, vignette: 0.3, grain: 0.022,
    onResize: (w, h) => {
      set.walk?.fit();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      hair.u.uAspect.value = w / h;
      hair.u.uWidth.value = Math.tan((camera.fov * Math.PI) / 360) * 6.6 * (w / h) * 1.12 + 0.12;
      hair.u.uPixel.value = 2 / (h * Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2));
    },
    draw: () => {
      const { renderer } = stage;
      if (parting) set.walk?.draw(); else renderer.clear();
      if (!hair.mesh.visible) return;
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(scene, camera);
      renderer.autoClear = true;
    },
  });
  set.walk = await createDepthWalk(stage, ROOM, progress);
  const { walk } = set;
  stage.resize();

  const beats = createBeats(screen);
  const hand = new THREE.Vector3();
  let reach = 0;

  const reel = createReel({
    track,
    onFrame(r, dt) {
      const p = r.p;
      const time = r.still ? 0 : r.time;
      let i = 0;
      while (i < CHANGE.length - 1 && p > (CHANGE[i][1] + CHANGE[i + 1][0]) / 2) i++;
      const amount = Math.min(1, Math.max(0, (p - CHANGE[i][0]) / (CHANGE[i][1] - CHANGE[i][0])));
      hair.between(LOOKS[i], LOOKS[i + 1], amount);
      const part = smooth(PART[0], PART[1], p);
      hair.u.uPart.value = part;
      hair.mesh.visible = part < 0.995;
      parting = part > 0.001;

      // Close to the hair at the start, a step back to see the curls.
      const push = windowed(p, 0.0, 0.2, 0.55, 0.72);
      camera.position.set(lerp(0.25, -0.2, p) + r.pointer.x * 0.12, 0.15 - r.pointer.y * 0.08, lerp(6.0, 4.9, push) - part * 0.6);
      camera.lookAt(lerp(0.1, 0, p), 0, 0);
      hair.u.uEye.value.copy(camera.position);
      hair.u.uTime.value = time;
      // The lamp crosses the salon as you scroll, so the shine travels through the hair.
      hair.u.uLight.value.set(lerp(-2.8, 2.6, (p * 2.3) % 1) + r.pointer.x * 1.4, 2.1 + Math.sin(p * 9) * 0.9, 3.6);
      const half = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      reach += ((r.still ? 0 : Math.min(1, Math.hypot(r.pointer.x, r.pointer.y) * 3)) - reach) * Math.min(1, dt * 3);
      hand.set(r.pointer.x * half * camera.aspect, -r.pointer.y * half, reach * (1 - part));
      hair.u.uPointer.value.copy(hand);

      walk.move(lerp(0, 1.7, smooth(PART[0], 1, p)), { x: r.pointer.x * 0.06, y: -r.pointer.y * 0.03, yaw: -r.pointer.x * 0.015, pitch: -r.pointer.y * 0.008 });
      stage.film.uVignette.value = lerp(0.3, 0.2, part);
      beats.update(p, r.still);
      stage.render(time, dt);
    },
  });
  return () => { reel.destroy(); beats.destroy(); hair.mesh.geometry.dispose(); hair.mesh.material.dispose(); stage.dispose(); };
}

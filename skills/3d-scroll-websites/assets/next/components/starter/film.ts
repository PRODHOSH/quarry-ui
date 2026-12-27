import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createReel, keys, smooth } from "@/lib/cinema/reel";
import { createStage } from "@/lib/cinema/stage";
import { createHair, type Look } from "./hair";

/** Each look is how wavy, how curly, and the colour of root, tip and shine. */
const LOOKS: Look[] = [
  { wave: 0.12, curl: 0, root: "#2a0b07", tip: "#7d2a17", shine: "#ffc9a6" },
  { wave: 0.75, curl: 0, root: "#6d1d08", tip: "#d9662a", shine: "#ffd0a0" },
  { wave: 0.1, curl: 1, root: "#1d0c08", tip: "#5a2c1b", shine: "#ffd2b0" },
];

/** All times are film positions from 0 to 1, and the words in page.tsx use the same ones. A repeated value holds the shot still. */
const CHANGE = [[0.15, 0.31], [0.44, 0.6]] as const;
const PART = [0.74, 0.92] as const;
const DISTANCE = [[0, 4.9], [0.12, 4.9], [0.3, 5.6], [0.42, 5.6], [0.58, 6.1], [0.72, 6.1], [1, 5.4]] as const;

const DARK = new THREE.Color(0x140605);
const WINE = new THREE.Color(0x5a1620);

export async function mountStarter({ canvas, track, screen, progress }: FilmContext) {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const hair = createHair(small ? 8000 : 20000, small ? 48 : 52);
  const ground = new THREE.Color();
  const stage = createStage(canvas, {
    fov: 30, bloom: { strength: 0.16, radius: 0.8, threshold: 0.8 }, vignette: 0.3, grain: 0.022,
    onResize: (w, h) => {
      hair.u.uAspect.value = w / h;
      hair.u.uWidth.value = Math.tan((30 * Math.PI) / 360) * 6.6 * (w / h) * 1.12 + 0.12;
      hair.u.uPixel.value = 2 / (h * Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2));
    },
  });
  stage.scene.background = ground;
  stage.scene.add(hair.mesh);
  progress(1);

  const beats = createBeats(screen);
  let reach = 0;
  const reel = createReel({
    track,
    onFrame(r, dt) {
      const { p } = r;
      // Under reduced motion time stands still, so nothing moves unless the visitor scrolls.
      const time = r.still ? 0 : r.time;
      const i = p > (CHANGE[0][1] + CHANGE[1][0]) / 2 ? 1 : 0;
      hair.between(LOOKS[i], LOOKS[i + 1], Math.min(1, Math.max(0, (p - CHANGE[i][0]) / (CHANGE[i][1] - CHANGE[i][0]))));

      const part = smooth(PART[0], PART[1], p);
      // It stops before the hair has gone, so curls still frame the last words.
      hair.u.uPart.value = part * 0.56;
      ground.lerpColors(DARK, WINE, smooth(0, 0.35, part));
      stage.film.uVignette.value = 0.3 * (1 - part);

      const z = keys(DISTANCE, p);
      stage.camera.position.set(0.2 - p * 0.3 + r.pointer.x * 0.12, 0.15 - r.pointer.y * 0.08, z);
      stage.camera.lookAt(0, 0, 0);
      hair.u.uEye.value.copy(stage.camera.position);
      hair.u.uTime.value = time;
      // The lamp crosses the room as you scroll, so the shine travels through the hair.
      hair.u.uLight.value.set(-2.8 + ((p * 2.3) % 1) * 5.4 + r.pointer.x * 1.4, 2.1 + Math.sin(p * 9) * 0.9, 3.6);
      // The pointer runs through it like a hand.
      const half = Math.tan((30 * Math.PI) / 360) * z;
      reach += ((r.still ? 0 : Math.min(1, Math.hypot(r.pointer.x, r.pointer.y) * 3)) - reach) * Math.min(1, dt * 3);
      hair.u.uPointer.value.set(r.pointer.x * half * stage.camera.aspect, -r.pointer.y * half, reach * (1 - part));

      beats.update(p, r.still);
      stage.render(time, dt);
    },
  });
  return () => { reel.destroy(); beats.destroy(); stage.dispose(); };
}

import { ASSETS } from "@/lib/corvelle/assets";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createDepthWalk, type DepthWalk, type Plate } from "@/lib/cinema/depth-walk";
import { clamp, createReel, keys, smooth } from "@/lib/cinema/reel";
import { createStage } from "@/lib/cinema/stage";
import { createScenery, createSnow } from "./scenery";

const at = (name: string) => ({ image: `${ASSETS}/${name}.webp`, depth: `${ASSETS}/${name}.bin` });

/** `scale` comes from the depth map and `rect` is where the door sits in the picture. */
const PLATES: Plate[] = [
  { ...at("platform"), scale: 0.4249, horizon: 0.47, door: { rect: [0.4605, 0.312, 0.5485, 0.728], kind: "slide", distance: 6, lead: 1.9, fade: [0.8, 0.1] } },
  { ...at("lounge"), scale: 0.5465, horizon: 0.47, door: { rect: [0.4705, 0.3625, 0.5285, 0.647], kind: "slide" } },
  { ...at("dining"), scale: 0.9648, horizon: 0.47, door: { rect: [0.4645, 0.3425, 0.5365, 0.69], kind: "slide" } },
  { ...at("observation"), scale: 0.8869, horizon: 0.47 },
];

/** The night as [film position, minutes after 21:00]. The clock in the corner and the light outside both read it. */
const NIGHT = [[0, 4], [0.1, 4], [0.32, 122], [0.56, 268], [0.74, 505], [0.86, 596], [1, 632]] as const;

export async function mountCorvelle({ canvas, track, screen, progress }: FilmContext) {
  const set: { walk?: DepthWalk; land?: Awaited<ReturnType<typeof createScenery>> } = {};
  const snow = createSnow();
  const stage = createStage(canvas, {
    background: 0x04070d, far: 2200, near: 0.08, bloom: { strength: 0.16, radius: 0.7, threshold: 0.86 }, vignette: 0.5, grain: 0.035,
    onResize: (_w, h) => { set.walk?.fit(); snow.uniforms.uSize.value = h * (window.devicePixelRatio > 1 ? 2 : 1); },
    draw: () => {
      set.walk?.draw(set.land && { scene: set.land.scene, from: 1 });
      if (snow.uniforms.uFade.value > 0.01) stage.renderer.render(snow.scene, stage.camera);
    },
  });
  const [rooms, land] = await Promise.all([createDepthWalk(stage, PLATES, progress), createScenery(stage)]);
  set.walk = rooms;
  set.land = land;
  const [a, b, c, d] = rooms.stops;

  const path = [
    [0, 0], [0.05, 0.25], [0.21, b], [0.34, b + 1.0], [0.46, c], [0.60, c + 0.8], [0.71, d], [0.9, d + 0.3], [1, d + 0.42],
  ] as const;
  const doors = [[0.085, 0.13], [0.375, 0.42], [0.625, 0.67]] as const;

  const beats = createBeats(screen);
  const clock = screen.querySelector<HTMLElement>("[data-clock]");
  const rail = screen.querySelector<HTMLElement>("[data-rail]");
  const stops = [...screen.querySelectorAll<HTMLElement>("[data-stop]")];
  let last = a;

  const reel = createReel({
    track,
    onFrame(r, dt) {
      const p = r.p;
      const z = keys(path, p);
      const speed = Math.abs(z - last) / Math.max(dt, 0.001);
      last = z;
      doors.forEach(([from, to], i) => rooms.open(i, smooth(from, to, p)));

      const sway = r.still ? 0 : smooth(0.16, 0.24, p);
      const t = r.time;
      rooms.move(z, {
        x: r.pointer.x * 0.07 + Math.sin(t * 0.9) * 0.012 * sway,
        y: -r.pointer.y * 0.035 + Math.sin(t * 2.3) * 0.006 * sway,
        yaw: -r.pointer.x * 0.02,
        pitch: -r.pointer.y * 0.012 + keys([[0.7, 0], [0.8, 0.028], [0.9, 0.008], [1, 0]], p),
        roll: Math.sin(t * 0.8) * 0.0028 * sway,
      });

      const dawn = smooth(0.7, 0.93, p);
      land.update(z, r.still ? 4 : t, dawn, smooth(0.79, 0.95, p));
      const tint = rooms.rooms[3].mesh.material.uniforms.uTint.value;
      tint.setRGB(1 + dawn * 0.16, 1 + dawn * 0.02, 1 - dawn * 0.06);
      snow.uniforms.uTime.value = t;
      snow.uniforms.uFade.value = 1 - smooth(0.08, 0.16, p);
      stage.film.uSpeed.value = r.still ? 0 : clamp(speed * 0.011, 0, 0.13);

      beats.update(p, r.still);
      const minutes = Math.round(keys(NIGHT, p)) + 21 * 60;
      if (clock) clock.textContent = `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
      const along = clamp(keys(NIGHT, p) / 632);
      rail?.style.setProperty("--along", String(along));
      stops.forEach((el) => { el.dataset.passed = String(along >= Number(el.dataset.stop) - 0.004); });
      stage.render(t, dt);
    },
  });

  return () => { reel.destroy(); beats.destroy(); stage.dispose(); };
}

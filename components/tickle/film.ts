import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createReel, keys, lerp, smooth, windowed } from "@/lib/cinema/reel";
import { createStage } from "@/lib/cinema/stage";
import { FLAVOURS } from "@/lib/tickle/data";
import { createCans, createStudio } from "./can";
import { createBackdrop, createBubbles, createFruit, createLiquid, createWord, drink } from "./soda";

const [ORANGE, LIME, CHERRY] = FLAVOURS;
/** The giant words. `at` is when each one arrives and leaves in film time. */
const WORDS = [
  { wide: ["Tickle"], tall: ["Tickle"], color: ORANGE.word, at: [-1, -0.5, 0.075, 0.115] },
  { wide: ["Blood", "orange"], tall: ["Blood", "orange"], color: ORANGE.word, at: [0.10, 0.145, 0.205, 0.245] },
  { wide: ["Lime"], tall: ["Lime"], color: LIME.word, at: [0.235, 0.28, 0.345, 0.385] },
  { wide: ["Sour", "cherry"], tall: ["Sour", "cherry"], color: CHERRY.word, at: [0.375, 0.42, 0.49, 0.53] },
  { wide: ["It tickles"], tall: ["It", "tickles"], color: "#fff0e2", at: [0.605, 0.65, 0.715, 0.75] },
  { wide: ["All gone?"], tall: ["All", "gone?"], color: ORANGE.word, at: [0.875, 0.925, 2, 3] },
] as const;
/** When the flavour changes, from the can outwards. */
const SWAPS = [[0.225, 0.275], [0.365, 0.415]] as const;

export async function mountTickle({ canvas, track, screen, progress }: FilmContext) {
  const small = window.innerWidth < 700;
  const stage = createStage(canvas, { fov: 30, near: 0.1, far: 60, background: 0xff6a2b, vignette: 0.05, grain: 0.018 });
  const { renderer, scene, camera } = stage;
  const font = getComputedStyle(screen).getPropertyValue("--font-bagel").trim() || "sans-serif";
  await document.fonts.load(`400 300px ${font}`);
  progress(0.15);

  scene.environment = createStudio(renderer);
  scene.environmentIntensity = 0.9;
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-4, 5, 6);
  scene.add(sun);
  const backdrop = createBackdrop();
  const liquid = createLiquid();
  const bubbles = [createBubbles(small ? 150 : 300, 3, 0.022), createBubbles(small ? 80 : 150, 21, 0.05)];
  const words = WORDS.map((w) => ({ ...w, wide: createWord([...w.wide], w.color, font), tall: createWord([...w.tall], w.color, font) }));
  progress(0.4);
  const fruit = await createFruit(renderer);
  progress(0.7);
  const factory = createCans(font, small);
  const cans = [factory.make(0), factory.make(1), factory.make(2)];
  for (const c of cans) { c.group.traverse((o) => { o.renderOrder = 8; }); c.group.rotation.order = "ZXY"; scene.add(c.group); }
  scene.add(backdrop.mesh, liquid.back, liquid.front, ...bubbles.map((b) => b.mesh), ...words.flatMap((w) => [w.wide.mesh, w.tall.mesh]), ...fruit.sets.flatMap((s) => s.meshes));
  progress(1);
  stage.resize();

  const colour = (hex: string) => new THREE.Color(hex);
  const back = FLAVOURS.map((f) => colour(f.back));
  const sodaLight = colour("#ff4d78"), sodaDeep = colour("#a3062f");
  drink.uLight.value.copy(sodaLight);
  drink.uDeep.value.copy(sodaDeep);
  const beats = createBeats(screen);
  let slosh = 0;

  const reel = createReel({
    track,
    onFrame(r, dt) {
      const p = r.p;
      const time = r.still ? 0 : r.time;
      const aspect = stage.width / stage.height;
      const tall = aspect < 0.9;
      drink.uTime.value = time;
      drink.uAspect.value = aspect;

      // Orange turns to lime, lime to cherry, and the empty glass at the end is orange again.
      const swap = SWAPS.map(([a, b]) => smooth(a, b, p));
      const now = p < SWAPS[1][0] ? 0 : p < 0.6 ? 1 : 2;
      const u = backdrop.u;
      u.uFrom.value.copy(back[now === 2 ? 0 : now]);
      u.uTo.value.copy(back[now === 2 ? 0 : now + 1]);
      u.uOpen.value = now === 2 ? 0 : swap[now];
      u.uAt.value.set(0.5, 0.5);

      // Rises like a poured drink, then goes down in three gulps.
      const level = keys([[0, -0.16], [0.51, -0.16], [0.535, 0.02], [0.63, 1.16], [0.755, 1.16], [0.785, 0.74], [0.805, 0.74], [0.835, 0.36], [0.855, 0.36], [0.895, -0.16], [1, -0.16]], p);
      slosh += (Math.min(1, Math.abs(r.v) * 7) * (level > -0.1 && level < 1.1 ? 1 : 0) - slosh) * (1 - Math.exp(-dt * 2.4));
      drink.uLevel.value = level;
      drink.uSlosh.value = r.still ? 0 : slosh;
      const wet = level > -0.12;
      liquid.back.visible = liquid.front.visible = bubbles[0].mesh.visible = bubbles[1].mesh.visible = wet;
      for (const b of bubbles) b.u.uRush.value = p * 2.2;

      // The camera leans in while everything is under the surface.
      const under = windowed(p, 0.55, 0.65, 0.73, 0.80);
      camera.position.set(r.pointer.x * 0.35, -r.pointer.y * 0.22, lerp(11, tall ? 10.4 : 9.4, under));
      camera.lookAt(0, 0, 0);
      const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(15)) * 14, viewW = viewH * aspect;

      for (const w of words) {
        const on = tall ? w.tall : w.wide;
        (tall ? w.wide : w.tall).mesh.visible = false;
        const enter = 1 - smooth(w.at[0], w.at[1], p), leave = smooth(w.at[2], w.at[3], p);
        on.mesh.visible = enter < 0.999 && leave < 0.999;
        if (!on.mesh.visible) continue;
        const width = Math.min(viewW * (w === words[4] ? 0.8 : tall ? 0.96 : 0.94), (viewH * (tall ? 0.62 : 0.88)) / on.ratio);
        on.mesh.scale.setScalar(width);
        // On a phone the words stand above the can instead of behind it.
        on.mesh.position.set(0, tall ? viewH * 0.385 - (on.ratio * width) / 2 : 0, -3);
        on.u.uIn.value = leave > 0 ? -leave : enter;
        on.u.uWobble.value = r.still ? 0 : 1 + under * 1.4;
        on.mesh.renderOrder = w === words[4] ? 5 : 1;
      }

      const kinds = [
        [-0.5, -0.4, 0.21, 0.29], [0.215, 0.29, 0.35, 0.43], [0.355, 0.43, 0.78, 0.88], [0.565, 0.66, 0.76, 0.86],
      ];
      fruit.sets.forEach((s, i) => {
        const [a, b, c, d] = kinds[i];
        const enter = 1 - smooth(a, b, p), leave = smooth(c, d, p);
        const last = i === 0 && p > 0.86 ? 1 - smooth(0.885, 0.97, p) : null;
        // Orange comes back at the very end. Cherries sink with the drink instead of flying off.
        s.u.uIn.value = last !== null ? -last : leave > 0 ? (i > 1 ? -leave : leave) : -enter;
        for (const m of s.meshes) m.visible = Math.abs(s.u.uIn.value) < 0.995;
        s.u.uTall.value = tall ? 1 : 0;
        s.u.uSpread.value = tall ? 0.40 : Math.min(1.1, aspect / 1.6);
        s.u.uPush.value.set(-r.pointer.x * 0.35, r.pointer.y * 0.25);
      });

      // One can carries the whole film. Its two friends join it at the end.
      const main = cans[0];
      const size = tall ? 0.56 : 0.86;
      const last = smooth(0.885, 0.965, p);
      const turn = keys([[0, 0.25], [0.09, 0.0], [0.155, Math.PI], [0.21, Math.PI], [0.285, Math.PI * 3], [0.35, Math.PI * 3], [0.425, Math.PI * 5], [0.50, Math.PI * 5], [0.66, Math.PI * 6], [0.75, Math.PI * 6.25], [0.95, Math.PI * 9]], p) + Math.PI / 2;
      const tilt = keys([[0, -0.20], [0.09, -0.16], [0.155, 0.17], [0.21, 0.14], [0.285, -0.15], [0.35, -0.12], [0.425, 0.17], [0.50, 0.12], [0.60, -0.05], [0.66, -0.30], [0.75, -0.22], [0.95, 0]], p);
      main.group.rotation.set(0.10 + Math.sin(time * 0.7) * 0.025 + r.pointer.y * 0.06 + under * 0.12, turn + r.pointer.x * 0.25, tilt + Math.sin(time * 0.55) * 0.02);
      const low = tall ? -0.42 : 0;
      main.group.position.set(0, low + Math.sin(time * 0.9) * 0.05 + under * 0.08, 0);
      main.group.scale.setScalar(size * lerp(1, tall ? 0.96 : 0.90, last));
      const { uA, uB, uWipe } = main.u;
      const L = factory.labels;
      if (p < SWAPS[1][0]) { uA.value = L[0]; uB.value = L[1]; uWipe.value = swap[0]; }
      else if (p < 0.6) { uA.value = L[1]; uB.value = L[2]; uWipe.value = swap[1]; }
      else { uA.value = L[2]; uB.value = L[0]; uWipe.value = smooth(0.80, 0.88, p); }

      const gap = tall ? 0.90 : 1.95;
      [cans[1], cans[2]].forEach((c, i) => {
        const side = i ? 1 : -1;
        c.group.visible = last > 0.001;
        if (!c.group.visible) return;
        const late = smooth(0.89 + i * 0.012, 0.965 + i * 0.012, p);
        c.group.position.set(side * lerp(8, gap, late), low + Math.sin(time * 0.9 + side) * 0.05 - 0.06, tall ? -1.3 : -0.7);
        c.group.rotation.set(0.10, -Math.PI / 2 + side * lerp(6, 0.1, late) + r.pointer.x * 0.25, side * lerp(-0.7, -0.09, late));
        c.group.scale.setScalar(main.group.scale.x);
      });
      beats.update(p, r.still);
      stage.render(time, dt);
    },
  });
  return () => { reel.destroy(); beats.destroy(); scene.environment?.dispose(); factory.labels.forEach((l) => l.dispose()); stage.dispose(); };
}

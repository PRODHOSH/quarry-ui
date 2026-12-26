import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createReel, keys, lerp, smooth, windowed } from "@/lib/cinema/reel";
import { createStage } from "@/lib/cinema/stage";
import { createBunch, createMeadow, createSign } from "./meadow";

/** Three signs in the field: where each stands, and when it is up. The last pair of numbers is when it goes down. */
const SIGNS = [
  { z: -5.2, at: [-1, -0.5, 0.115, 0.175], wide: ["Good things", "grow here"], tall: ["Good", "things", "grow", "here"], color: "#b3132b" },
  { z: -21.2, at: [0.185, 0.27, 0.345, 0.405], wide: ["Cut at six"], tall: ["Cut", "at six"], color: "#b3132b" },
  { z: -37.2, at: [0.415, 0.495, 0.57, 0.625], wide: ["Yours", "by noon"], tall: ["Yours", "by", "noon"], color: "#0f4c33" },
] as const;

/** Light through the morning: film time, colour near the ground, colour overhead. */
const SKY = [[0, "#ffd9a6", "#ff9a86"], [0.3, "#ffe2a8", "#ffb27e"], [0.55, "#fff0b4", "#ffcf4a"], [0.74, "#ffd53f", "#ffd02e"]] as const;

export async function mountFieldDay({ canvas, track, screen, progress }: FilmContext) {
  const small = window.innerWidth < 700;
  const stage = createStage(canvas, { fov: 40, near: 0.1, far: 120, background: 0xffd9a6, vignette: 0, grain: 0.02 });
  const { renderer, camera } = stage;
  // The words are drawn with the page's own headline font.
  const font = getComputedStyle(screen).getPropertyValue("--font-rammetto").trim() || "sans-serif";
  await document.fonts.load(`400 300px ${font}`);
  progress(0.2);
  const meadow = await createMeadow(renderer, SIGNS.map((s) => s.z), small);
  progress(0.7);
  const bunch = await createBunch(renderer, meadow.map, small);
  progress(1);
  stage.scene.add(meadow.scene, bunch.group);

  const signs = SIGNS.map((s) => {
    const make = { wide: createSign([...s.wide], s.color, font), tall: createSign([...s.tall], s.color, font) };
    // Signs are drawn between the flowers behind them and the flowers in front of them.
    const order = 3 + 2 * SIGNS.filter((o) => o.z < s.z).length;
    for (const m of [make.wide, make.tall]) { m.mesh.renderOrder = order; m.mesh.position.z = s.z; stage.scene.add(m.mesh); }
    return { ...s, ...make };
  });
  const sky = SKY.map(([at, low, high]) => ({ at, low: new THREE.Color(low), high: new THREE.Color(high) }));
  stage.resize();
  const beats = createBeats(screen);

  const reel = createReel({
    track,
    onFrame(r, dt) {
      const p = r.p;
      const time = r.still ? 0 : r.time;
      const aspect = stage.width / stage.height;
      const tall = aspect < 0.9;
      camera.fov = tall ? 56 : 40;
      camera.updateProjectionMatrix();

      const z = keys([[0, 0.4], [0.115, -0.5], [0.27, -16.0], [0.345, -16.7], [0.495, -32.0], [0.57, -32.7], [0.74, -40]], p);
      const dip = windowed(p, 0.13, 0.19, 0.19, 0.27) + windowed(p, 0.36, 0.41, 0.41, 0.49);
      const y = 1.02 - dip * 0.34 + Math.sin(time * 0.5) * 0.012;
      camera.position.set(r.pointer.x * 0.22 + Math.sin(z * 0.28) * 0.5 * dip, y - r.pointer.y * 0.06, z);
      camera.rotation.set(0.085 + dip * 0.05 + r.pointer.y * 0.006, -r.pointer.x * 0.016, Math.sin(z * 0.28) * -0.03 * dip);

      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      for (const s of signs) {
        const up = windowed(p, s.at[0], s.at[1], s.at[2], s.at[3]);
        const m = tall ? s.tall : s.wide;
        (tall ? s.wide : s.tall).mesh.visible = false;
        m.mesh.visible = up > 0.001;
        const view = 2 * half * 4.9;
        const size = Math.min(view * aspect * 0.88, (view * (tall ? 0.56 : 0.5)) / m.ratio);
        m.mesh.scale.setScalar(size);
        // A small overshoot on the way up, like something springing out of the grass.
        const pop = up + Math.sin(up * Math.PI) * 0.1;
        m.mesh.position.y = lerp(-m.ratio * size * 1.1, tall ? 0.72 : 0.62, pop);
      }

      const l = meadow.light;
      let i = 1;
      while (i < sky.length - 1 && p > sky[i].at) i++;
      const mix = smooth(sky[i - 1].at, sky[i].at, p);
      l.uHaze.value.copy(sky[i - 1].low).lerp(sky[i].low, mix);
      l.uTop.value.copy(sky[i - 1].high).lerp(sky[i].high, mix);
      l.uTime.value = time;
      l.uDay.value = smooth(0.1, 0.55, p);
      l.uSun.value.set(lerp(tall ? 0.76 : 0.80, 0.68, smooth(0, 0.6, p)), lerp(tall ? 0.80 : 0.60, 1.25, smooth(0.02, 0.58, p)));
      meadow.sky.uniforms.uAspect.value = aspect;

      // The field drops away, the stems go up, and the paper is waiting for them.
      const end = smooth(0.635, 0.80, p);
      l.uSink.value = end * 2.6;
      l.uFade.value = 1 - smooth(0.72, 0.80, p);
      const g = bunch.group;
      g.visible = p > 0.62;
      if (g.visible) {
        const come = smooth(0.645, 0.755, p);
        const scale = tall ? 0.93 : 1.02;
        const away = 5;
        const x = tall ? 0 : half * away * aspect * 0.44;
        g.position.set(x, lerp(-4.6, tall ? 0.62 : -0.02, come) + Math.sin(time * 0.8) * 0.02, -away).applyMatrix4(camera.matrixWorld.compose(camera.position, camera.quaternion, camera.scale));
        g.quaternion.copy(camera.quaternion);
        g.rotateZ(lerp(0.25, tall ? 0.03 : 0.07, come) - r.pointer.x * 0.02);
        g.scale.setScalar(scale);
        bunch.fly.uFly.value = smooth(0.62, 0.93, p) * 0.35 + ((p - 0.62) / 0.29) * 0.65;
        bunch.uniforms.uGrow.value = smooth(0.735, 0.915, p);
      }
      beats.update(p, r.still);
      stage.render(time, dt);
    },
  });
  return () => { reel.destroy(); beats.destroy(); stage.dispose(); };
}

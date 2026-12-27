import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { clamp, createReel, keys, lerp, smooth, windowed } from "@/lib/cinema/reel";
import { createStage } from "@/lib/cinema/stage";
import { DOOR, LINE, PRINTS, START, STEP, TRAY } from "@/lib/ines-varga/data";
import { createDarkroom } from "./darkroom";

/** The bench looks almost black under the red lamp, and turns out to be pale birch. */
const NIGHT = new THREE.Color(0x54483f);
const BIRCH = new THREE.Color(0xe2cfae);

export async function mountInesVarga({ canvas, track, screen, progress }: FilmContext) {
  let fit = 1;
  const stage = createStage(canvas, {
    fov: 34, background: 0x080101, bloom: { strength: 0.22, radius: 0.75, threshold: 0.7 }, vignette: 0.55, grain: 0.05,
    onResize: (w, h) => { fit = Math.max(1, 1.45 / (w / h)); },
  });
  const room = await createDarkroom(stage, progress);
  const { sheets, shared, lineX, sag, level } = room;
  const { camera } = stage;
  const beats = createBeats(screen);
  const look = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const flat = new THREE.Plane(new THREE.Vector3(0, 1, 0), -level);
  const hit = new THREE.Vector3();
  const spot = new THREE.Vector2(9, 9);
  let moved = 0;
  let idle = 0;
  let inTray = false;
  const inked = new Array(TRAY).fill(false);
  const site = screen.closest<HTMLElement>("[data-site]") ?? screen;
  let light = false;
  site.dataset.light = "false";
  stage.resize();

  // Touch the developer with the pointer and it ripples.
  const onMove = (e: PointerEvent) => {
    if (!inTray || reel.still || e.timeStamp - moved < 110) return;
    moved = e.timeStamp;
    const b = canvas.getBoundingClientRect();
    spot.set(((e.clientX - b.left) / b.width) * 2 - 1, -(((e.clientY - b.top) / b.height) * 2 - 1));
    ray.setFromCamera(spot, camera);
    if (ray.ray.intersectPlane(flat, hit)) room.drop(hit.x, hit.z, 0.5);
  };
  screen.addEventListener("pointermove", onMove, { passive: true });

  const eyeY = [[0, 1.02], [START, 1.1], [DOOR - 0.03, 1.0], [DOOR + 0.095, 1.1], [LINE, 1.42], [1, 1.44]] as const;
  const eyeZ = [[0, 0.72], [START, 0.5], [DOOR - 0.03, 0.4], [DOOR + 0.095, 0.62], [LINE, 0.72], [0.94, 0.72], [1, 1.25]] as const;
  const atY = [[0, 0.02], [START, 0.02], [DOOR + 0.095, 0.03], [LINE, 1.38], [1, 1.4]] as const;
  const atZ = [[0, 0.02], [DOOR + 0.095, 0], [LINE, -1.02], [1, -1.02]] as const;
  const wide = lineX(PRINTS.length - 1);

  const reel = createReel({
    track, ease: 170,
    onFrame(r, dt) {
      const { p, still } = r;
      const time = still ? 0 : r.time;
      inTray = p < DOOR + 0.03;
      room.tick(still ? 0 : dt, time);

      const day = smooth(DOOR, DOOR + 0.075, p);
      shared.uDay.value = day;
      room.table.uniforms.uColor.value.lerpColors(NIGHT, BIRCH, day);
      let rock = 0.32;

      sheets.forEach((mesh, i) => {
        const u = mesh.material.uniforms;
        const from = START + STEP * i;
        if (i < TRAY && p < from + STEP) {
          // Slides in from the right, sinks, comes up, then leaves to the left.
          const enter = smooth(from - 0.055, from + 0.005, p);
          const leave = smooth(from + STEP - 0.05, from + STEP, p);
          mesh.visible = enter > 0.001 && leave < 0.999;
          const x = (1 - enter) * 0.95 - leave * 1.05;
          const lift = Math.sin(clamp(1 - enter) * Math.PI) * 0.1 + (1 - enter) * 0.09 + leave * 0.16;
          const sway = still ? 0 : Math.sin(time * 0.8 + i) * 0.012 * enter * (1 - leave);
          mesh.position.set(x + sway, 0.022 + lift, 0.004);
          mesh.rotation.set(-Math.PI / 2, 0, 0);
          mesh.rotation.y = (1 - enter) * 0.22 - leave * 0.3;
          mesh.rotation.z = 0.02 - i * 0.02 + sway;
          u.uCurl.value = (1 - enter) * 0.25 + leave * 0.4;
          u.uSway.value = 0;
          u.uWet.value = enter * enter * (1 - leave);
          u.uDev.value = smooth(from + 0.012, from + STEP * 0.62, p);
          rock = Math.max(rock, windowed(p, from - 0.02, from + 0.01, from + 0.03, from + 0.09) * 1.25);
          const landed = p > from - 0.004;
          if (landed !== inked[i]) { inked[i] = landed; if (landed && !still) { room.drop(0.12, 0.05, 1.3); room.drop(-0.16, -0.06, 0.8); } }
        } else {
          mesh.visible = p > DOOR + 0.05;
          const x = lineX(i);
          const wind = still ? 0 : Math.sin(time * 0.9 + i * 1.7) * 0.05 + Math.sin(time * 1.7 + i * 0.9) * 0.02;
          mesh.position.set(x, sag(x) - 0.24, -1.0);
          mesh.rotation.set(wind * 0.18, still ? 0.02 : Math.sin(time * 0.6 + i * 2.3) * 0.05, (i % 2 ? 1 : -1) * 0.008);
          u.uCurl.value = 0.1;
          u.uSway.value = 0.12 + wind * 0.8;
          u.uWet.value = 0;
          u.uDev.value = 1;
        }
      });
      shared.uRock.value = rock;

      // A drip now and then, so the room never feels frozen.
      idle += dt;
      if (idle > 2.6 && inTray && !still) { idle = 0; room.drop((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.4, 0.55); }

      const walk = smooth(LINE - 0.02, 0.95, p);
      const lx = lerp(-wide, wide, walk) * smooth(DOOR + 0.095, LINE, p);
      const back = smooth(0.94, 1, p);
      look.set(lerp(lx, 0, back), keys(atY, p), keys(atZ, p));
      const line = smooth(DOOR + 0.095, LINE, p);
      const dist = lerp(fit, lerp(Math.max(0.62, fit * 0.62), Math.min(4.6, Math.max(2.05, fit * 2.05)), back), line);
      camera.position.set(lerp(lx, 0, back) + lerp(-0.1, 0.12 - walk * 0.24, line) + r.pointer.x * 0.05, keys(eyeY, p) - r.pointer.y * 0.03, keys(eyeZ, p));
      camera.position.sub(look).multiplyScalar(dist).add(look);
      camera.up.set(0, 1, 0);
      camera.lookAt(look);
      stage.film.uVignette.value = lerp(0.55, 0.16, day);
      stage.film.uGrain.value = lerp(0.055, 0.03, day);
      if (stage.bloom) stage.bloom.strength = lerp(0.24, 0.05, day);
      if (light !== day > 0.72) { light = !light; site.dataset.light = String(light); }
      beats.update(p, still);
      stage.render(time, dt);
    },
  });
  return () => { screen.removeEventListener("pointermove", onMove); reel.destroy(); beats.destroy(); stage.dispose(); };
}

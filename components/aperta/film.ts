import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createDepthWalk, type DepthWalk, type Plate } from "@/lib/cinema/depth-walk";
import { createReel, keys, lerp, smooth } from "@/lib/cinema/reel";
import { createStage } from "@/lib/cinema/stage";
import { ASSETS } from "@/lib/aperta/assets";
import { createEye, createSight } from "./eye";

const VIEW: Plate[] = [{ image: `${ASSETS}/view.webp`, depth: `${ASSETS}/view.bin`, scale: 0.4601, horizon: 0.4 }];
/** The moment the camera is through the pupil. */
const THROUGH = 0.55;

export async function mountAperta({ canvas, track, screen, progress }: FilmContext) {
  const set: { walk?: DepthWalk; eye?: Awaited<ReturnType<typeof createEye>> } = {};
  const sight = createSight();
  const view = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  sight.u.uView.value = view.texture;
  const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 60);
  let eyeOn = true;
  let viewOn = false;

  const stage = createStage(canvas, {
    background: 0x020c0d, bloom: { strength: 0.2, radius: 0.75, threshold: 0.82 }, vignette: 0.3, grain: 0.022,
    onResize: (w, h) => {
      set.walk?.fit();
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const ratio = stage.renderer.getPixelRatio();
      view.setSize(Math.round(w * ratio), Math.round(h * ratio));
      sight.u.uAspect.value = w / h;
      sight.u.uHeight.value = h * ratio;
    },
    draw: () => {
      const { renderer } = stage;
      if (viewOn && set.walk) {
        const out = renderer.getRenderTarget();
        renderer.setRenderTarget(view);
        renderer.clear();
        set.walk.draw();
        renderer.setRenderTarget(out);
        renderer.render(sight.scene, stage.camera);
      } else renderer.clear();
      if (eyeOn && set.eye) {
        renderer.autoClear = false;
        renderer.clearDepth();
        renderer.render(set.eye.scene, camera);
        renderer.autoClear = true;
      }
    },
  });
  const count = [0, 0];
  const report = () => progress((count[0] + count[1]) / 2);
  const [walk, eye] = await Promise.all([
    createDepthWalk(stage, VIEW, (v) => { count[0] = v; report(); }),
    createEye(stage.renderer).then((e) => { count[1] = 1; report(); return e; }),
  ]);
  set.walk = walk;
  set.eye = eye;
  walk.rooms[0].mesh.material.uniforms.uGlow.value = 0;
  stage.resize();

  const beats = createBeats(screen);
  const target = new THREE.Vector3();

  const reel = createReel({
    track,
    onFrame(r, dt) {
      const p = r.p;
      const time = r.still ? 0 : r.time;
      const tall = stage.width / stage.height < 0.9;
      eyeOn = p < THROUGH;
      viewOn = p > 0.40;

      if (eyeOn) {
        // Where the camera is and what it looks at. The second and third stops skim the surface like a landscape.
        const path = (list: readonly (readonly [number, number, number])[], times: readonly number[], k: 0 | 1 | 2) => keys(times.map((t, i) => [t, list[i][k]] as [number, number]), p);
        const times = [0, 0.09, 0.20, 0.30, 0.385, 0.44, THROUGH] as const;
        const from = tall
          ? ([[0, -0.42, 4.7], [0, -0.40, 4.5], [0.50, -1.02, 0.42], [-0.30, -0.98, 0.40], [0, -0.30, 4.6], [0, 0, 4.0], [0, 0, -0.02]] as const)
          : ([[-0.98, -0.02, 3.35], [-0.92, -0.02, 3.2], [0.62, -1.02, 0.40], [-0.42, -1.00, 0.36], [-0.62, 0, 3.5], [0, 0, 3.2], [0, 0, -0.02]] as const);
        const to = tall
          ? ([[0, -0.42, 0], [0, -0.40, 0], [0.10, 0.02, -0.02], [-0.08, 0.05, 0], [0, -0.30, 0], [0, 0, 0], [0, 0, -1]] as const)
          : ([[-0.98, -0.02, 0], [-0.92, -0.02, 0], [0.16, 0.02, -0.02], [-0.14, 0.06, 0], [-0.62, 0, 0], [0, 0, 0], [0, 0, -1]] as const);
        const skim = smooth(0.12, 0.2, p) * (1 - smooth(0.30, 0.37, p));
        camera.position.set(path(from, times, 0) + r.pointer.x * 0.10 * (1 - skim * 0.7), path(from, times, 1) - r.pointer.y * 0.08 * (1 - skim * 0.7), path(from, times, 2));
        target.set(path(to, times, 0), path(to, times, 1), path(to, times, 2));
        camera.up.set(0, 1, 0).lerp(new THREE.Vector3(0, 0, 1), skim).normalize();
        camera.lookAt(target);

        // The pupil is never quite still. In the dark it opens wide.
        const open = smooth(0.345, 0.43, p);
        const breathe = Math.sin(time * 0.9) * 0.007 + Math.sin(time * 2.3) * 0.004;
        eye.update(lerp(0.285, 0.66, open) + breathe - smooth(0, 0.6, Math.hypot(r.pointer.x, r.pointer.y)) * 0.018 * (1 - open));
        const u = eye.uniforms;
        u.uEye.value.copy(camera.position);
        u.uTime.value = time;
        u.uLight.value.set(lerp(-1.1, 1.5, smooth(0.08, 0.32, p)) + r.pointer.x * 1.5, lerp(1.3, 0.9, skim) - r.pointer.y * 1.1, lerp(1.7, 0.62, skim));
        u.uGain.value = lerp(1.12, 0.62, open);
        u.uWindow.value = 1 - skim;
        u.uInside.value = smooth(0.425, 0.50, p);
      }

      // The eye exam. Lens one helps, lens two helps more, lens three is the one, and it grows until it is all you see.
      const cx = tall ? 0 : 0.30, cy = tall ? 0.17 : 0.03, size = tall ? 0.205 : 0.33;
      const swing = (a: number, b: number, c: number, d: number, out: THREE.Vector4, blur: number) => {
        const k = 1 - smooth(a, b, p) + (d > c ? -smooth(c, d, p) : 0);
        const angle = k * 1.25;
        // Lenses hang on a wheel far below, so they arrive and leave along an arc.
        out.set(cx + Math.sin(angle) * 1.7, cy - 1.7 + Math.cos(angle) * 1.7, Math.abs(k) > 0.995 ? 0 : size, blur);
      };
      const { uLensA: A, uLensB: B } = sight.u;
      if (p < 0.725) { swing(0.575, 0.615, 0.655, 0.695, A.value, 0.46); swing(0.655, 0.695, 0.735, 0.775, B.value, 0.17); }
      else {
        swing(0.735, 0.775, 1, 1, A.value, 0);
        swing(0.655, 0.695, 0.735, 0.775, B.value, 0.17);
        const grow = smooth(0.80, 0.885, p);
        A.value.z = A.value.z > 0 ? lerp(size, 2.6, grow * grow) : 0;
        A.value.x = lerp(A.value.x, 0, grow);
        A.value.y = lerp(A.value.y, 0, grow);
      }
      sight.u.uDim.value = lerp(0.35, 1, smooth(0.44, THROUGH + 0.02, p));
      walk.move(lerp(0, 1.7, smooth(0.44, 1, p)), { x: r.pointer.x * 0.10, y: -r.pointer.y * 0.05, yaw: -r.pointer.x * 0.012, pitch: -r.pointer.y * 0.006 });
      if (stage.bloom) stage.bloom.strength = eyeOn ? 0.2 : 0.04;
      stage.film.uSpeed.value = r.still ? 0 : 0.05 * smooth(0.47, 0.52, p) * (1 - smooth(0.54, 0.57, p));
      beats.update(p, r.still);
      stage.render(time, dt);
    },
  });
  return () => {
    reel.destroy(); beats.destroy(); view.dispose();
    eye.scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
    eye.uniforms.uMap.value.dispose();
    stage.dispose();
  };
}

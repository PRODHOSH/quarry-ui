import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createDepthWalk, type DepthWalk, type Plate } from "@/lib/cinema/depth-walk";
import { clamp, createReel, keys, smooth } from "@/lib/cinema/reel";
import { createStage } from "@/lib/cinema/stage";
import { ASSETS } from "@/lib/tizzone/assets";
import { LAND, PLATES as DISHES, STEP, TABLE } from "@/lib/tizzone/data";
import { createTable } from "./table";

const at = (name: string) => ({ image: `${ASSETS}/${name}.webp`, depth: `${ASSETS}/${name}.bin` });

const PLATES: Plate[] = [
  { ...at("street"), scale: 0.3351, horizon: 0.47, door: { rect: [0.407, 0.235, 0.643, 0.855], kind: "melt", distance: 4.2, lead: 1.5, fade: [0.9, 0.1] } },
  { ...at("room"), scale: 0.6058, horizon: 0.47, door: { rect: [0.452, 0.435, 0.553, 0.532], kind: "melt", distance: 7.6, lead: 1.15, fade: [0.9, 0.08] } },
  { ...at("oven"), scale: 1.02, horizon: 0.47 },
];

/** Flames that climb up the screen, cover it, and burn away again. Also the sparks. */
function createFire() {
  const flames = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uCover: { value: 0 }, uAspect: { value: 1.6 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `uniform float uTime, uCover, uAspect; varying vec2 vUv;
        float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; } return s; }
        void main(){
          vec2 p = vec2(vUv.x * uAspect, vUv.y) * 2.3;
          vec2 q = vec2(fbm(p + vec2(0.0, -uTime * 0.9)), fbm(p + vec2(5.2, -uTime * 1.3)));
          float f = fbm(p * vec2(1.35, 0.75) + q * 1.9 + vec2(0.0, -uTime * 2.4));
          float heat = f * 1.55 + (uCover * 1.75 - 1.25) - vUv.y * 0.6 * (1.3 - uCover);
          float cover = smoothstep(0.03, 0.24, heat);
          heat = min(heat, 0.45 + f * 0.95);
          vec3 c = mix(vec3(0.22, 0.012, 0.0), vec3(0.95, 0.10, 0.008), smoothstep(0.05, 0.42, heat));
          c = mix(c, vec3(1.0, 0.40, 0.03), smoothstep(0.38, 0.80, heat));
          c = mix(c, vec3(1.0, 0.80, 0.34), smoothstep(0.80, 1.30, heat));
          gl_FragColor = vec4(c, cover);
        }`,
    }),
  );
  flames.frustumCulled = false;
  const n = 260;
  const seed = new Float32Array(n * 3).map(() => Math.random());
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(seed, 3));
  const sparks = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uFade: { value: 0 }, uSize: { value: 900 } },
    vertexShader: `uniform float uTime, uSize; varying float vA;
      void main(){ float life = fract(position.x + uTime * (0.10 + position.y * 0.16));
        vec2 p = vec2(position.y * 2.4 - 1.2 + sin(life * 9.0 + position.z * 20.0) * 0.06, -1.1 + life * 2.3);
        gl_Position = vec4(p, 0.0, 1.0); gl_PointSize = uSize * (0.0022 + 0.0042 * position.z); vA = (1.0 - life) * smoothstep(0.0, 0.1, life) * (0.6 + 0.4 * sin(uTime * 14.0 + position.z * 60.0)); }`,
    fragmentShader: `uniform float uFade; varying float vA; void main(){ float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.46, 0.10) * 1.9, smoothstep(0.5, 0.0, r) * vA * uFade); }`,
  }));
  sparks.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(sparks, flames);
  sparks.renderOrder = 2;
  return { scene, flames: flames.material.uniforms, sparks: sparks.material.uniforms };
}

/** The name on the awning, painted on the picture itself so it moves with the building. */
function createSign(family: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 300;
  const c = canvas.getContext("2d")!;
  c.font = `400 210px ${family}`;
  c.textAlign = "center";
  c.fillStyle = "#f6e6c8";
  c.fillText("Tizzone", 600, 216);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, color: 0xd9cdb8 }));
}

export async function mountTizzone({ canvas, track, screen, progress }: FilmContext) {
  const family = getComputedStyle(screen).getPropertyValue("--font-shrikhand").trim() || "serif";
  await document.fonts.load(`400 100px ${family}`, "Tizzonù");
  const set: { walk?: DepthWalk; table?: Awaited<ReturnType<typeof createTable>> } = {};
  const fire = createFire();
  let onTable = false;

  const stage = createStage(canvas, {
    background: 0x120704, bloom: { strength: 0.2, radius: 0.7, threshold: 0.84 }, vignette: 0.4, grain: 0.03,
    onResize: (w, h) => { set.walk?.fit(); set.table?.fit(w, h); fire.flames.uAspect.value = w / h; fire.sparks.uSize.value = h * Math.min(2, window.devicePixelRatio); },
    draw: () => {
      if (onTable) { if (set.table) stage.renderer.render(set.table.scene, set.table.camera); }
      else set.walk?.draw();
      stage.renderer.render(fire.scene, stage.camera);
    },
  });
  const [walk, table] = await Promise.all([createDepthWalk(stage, PLATES, progress), createTable(stage, family)]);
  set.walk = walk;
  set.table = table;
  stage.resize();

  const sign = createSign(family);
  sign.renderOrder = 5;
  const size = walk.hang(0, sign, 0.523, 0.163, 3.4);
  sign.scale.setScalar(size.height * 0.098);

  const [, room, oven] = walk.stops;
  const path = [[0, 0], [0.045, 0.12], [0.17, room], [0.27, room + 0.55], [0.36, oven], [0.44, oven + 0.22], [LAND, oven + 0.95]] as const;
  const beats = createBeats(screen);
  const site = screen.closest<HTMLElement>("[data-site]") ?? screen;
  const index = [...screen.querySelectorAll<HTMLElement>("[data-seek]")];
  const list = index[0]?.closest("nav");
  let last = 0;
  let ink = "";

  const reel = createReel({
    track,
    onFrame(r, dt) {
      const p = r.p;
      const t = r.time;
      const z = keys(path, p);
      const speed = Math.abs(z - last) / Math.max(dt, 0.001);
      last = z;
      onTable = p > LAND;

      walk.open(0, smooth(0.075, 0.125, p));
      walk.open(1, smooth(0.305, 0.345, p));
      walk.move(z, { x: r.pointer.x * 0.06, y: -r.pointer.y * 0.03, yaw: -r.pointer.x * 0.018, pitch: -r.pointer.y * 0.01 });
      for (const [i, amount] of [[1, 0.55], [2, 1]] as const) {
        const u = walk.rooms[i].mesh.material.uniforms;
        u.uFire.value = r.still ? 0 : amount;
        u.uTime.value = t;
      }

      // Plates glide in and rest: most of each step is spent still, so there is time to look and read.
      const raw = clamp((p - LAND - 0.035) / STEP - 0.5, 0, DISHES.length - 1);
      const whole = Math.floor(raw);
      const spot = whole + smooth(0.2, 0.8, raw - whole);
      table.update(spot, 1 - smooth(LAND + 0.005, LAND + 0.06, p), r.pointer, r.still ? 0 : t);

      fire.flames.uTime.value = t;
      fire.flames.uCover.value = smooth(0.455, LAND - 0.004, p) * (1 - smooth(LAND + 0.004, LAND + 0.04, p));
      fire.sparks.uTime.value = t;
      fire.sparks.uFade.value = r.still ? 0 : smooth(0.31, 0.38, p) * (1 - smooth(LAND, LAND + 0.03, p));
      stage.film.uSpeed.value = r.still || onTable ? 0 : clamp(speed * 0.006, 0, 0.05);
      if (stage.bloom) stage.bloom.strength = onTable ? 0 : 0.2;
      stage.film.uVignette.value = onTable ? 0.12 : 0.4;

      const now = Math.round(spot);
      const next = p > LAND + 0.02 && track.getBoundingClientRect().bottom > 60 ? TABLE[DISHES[now].cloth].ink : "#fdf0da";
      if (next !== ink) { ink = next; site.style.setProperty("--ink", ink); }
      index.forEach((el, i) => { el.dataset.on = String(onTable && i === now); });
      if (list) list.style.opacity = String(onTable ? 1 - smooth(0.06, 0.2, Math.abs(spot - now)) : 0);
      beats.update(p, r.still);
      stage.render(t, dt);
    },
  });

  const seek = (e: Event) => reel.scrollTo(Number((e.currentTarget as HTMLElement).dataset.seek));
  index.forEach((el) => el.addEventListener("click", seek));
  return () => { index.forEach((el) => el.removeEventListener("click", seek)); reel.destroy(); beats.destroy(); stage.dispose(); };
}

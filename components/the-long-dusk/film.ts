import * as THREE from "three";
import type { FilmContext } from "@/components/cinema/film";
import { createBeats } from "@/lib/cinema/beats";
import { createReel, keys, smooth } from "@/lib/cinema/reel";
import { createStage, loadTexture } from "@/lib/cinema/stage";
import { ASSETS } from "@/lib/the-long-dusk/assets";
import { HOURS } from "@/lib/the-long-dusk/data";

/** How far away every part of a picture is, as one over the distance. Zero is the sky. */
async function loadDepth(url: string) {
  const raw = new Uint16Array(await (await fetch(url)).arrayBuffer());
  let max = 1;
  for (const v of raw) if (v > max) max = v;
  const data = new Uint16Array(raw.length);
  for (let i = 0; i < raw.length; i++) data[i] = THREE.DataUtils.toHalfFloat(raw[i] / max);
  const t = new THREE.DataTexture(data, 640, 360, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

const FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tDawn, tNoon, tDusk, tNight, tRoom, tNear, tRoomNear;
  uniform float uTime, uHour, uPush, uInside, uRoomPush, uAspect, uZoom;
  uniform vec2 uCentre, uLook;
  const float LINE = .2715; // where the water meets the wall, from the bottom of the picture
  const vec2 DOOR = vec2(.5575, .3555); // the middle arch

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float swell(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + vec2(uTime * .22, -uTime * .13); a *= .52; } return s; }
  float lum(vec3 c) { return dot(c, vec3(.2126, .7152, .0722)); }

  // Moves the camera towards \`c\` through a flat picture. Near things grow faster than far ones, as they would in the real place.
  vec2 travel(sampler2D depth, vec2 uv, vec2 c, float push, vec2 side) {
    vec2 q = uv;
    for (int i = 0; i < 6; i++) { float n = texture2D(depth, q).r; q = c + (uv - c) * (1. - push * (.55 + n * .45)) - side * n; }
    return q;
  }

  // The house at any hour. The four pictures line up, so the light can change without anything moving.
  vec3 house(vec2 q, float blur) {
    vec3 a = textureLod(tDawn, q, blur).rgb, b = textureLod(tNoon, q, blur).rgb, c = textureLod(tDusk, q, blur).rgb, d = textureLod(tNight, q, blur).rgb;
    vec3 o = mix(a, b, smoothstep(7., 11.5, uHour)); o = mix(o, c, smoothstep(14.6, 19.4, uHour + (q.x - .5) * .8));
    // Lamps come on one window at a time.
    float bright = smoothstep(.02, .22, lum(d) - lum(c) * .7); vec2 cell = floor(q * vec2(15., 11.)); float turn = 19.75 + hash(cell + 3.) * 1.5;
    float lit = smoothstep(turn, turn + .07, uHour), dark = smoothstep(19.7, 21.7, uHour);
    float flick = 1. + (noise(vec2(uTime * 5., hash(cell) * 90.)) - .5) * .09 * bright;
    vec3 n = mix(mix(c, d, dark), max(c * (1. - dark * .8), d * 1.16) * flick, bright * lit); n = mix(n, mix(c, d * .4, dark), bright * (1. - lit));
    return mix(o, n, step(19.5, uHour));
  }

  void main() {
    vec2 k = uAspect > 1.7778 ? vec2(1., 1.7778 / uAspect) : vec2(uAspect / 1.7778, 1.);
    vec2 uv = (vUv - .5) * k / uZoom + uCentre;
    vec3 col = vec3(0.);
    if (uInside < 1.) {
      vec2 q = travel(tNear, uv, DOOR, uPush, uLook);
      if (q.y > LINE) {
        col = house(q, 0.);
        float sky = smoothstep(.05, .0, texture2D(tNear, q).r), night = smoothstep(21., 22.2, uHour);
        vec2 s = q * vec2(230., 130.); float r = hash(floor(s)); vec2 at = fract(s) - .5;
        col += sky * night * step(.985, r) * smoothstep(.2, 0., length(at)) * (.35 + .65 * sin(uTime * (1. + r * 3.) + r * 90.) * .5 + .3) * vec3(.8, .88, 1.) * .8;
        // Early mist lies on the water and climbs the wall a little.
        float mist = smoothstep(8.6, 6., uHour) * smoothstep(LINE + .2, LINE, q.y) * (.35 + .65 * swell(q * vec2(5., 16.) + uTime * .05)); col = mix(col, vec3(.95, .82, .72), mist * .42);
      } else {
        // Real water: waves get smaller with distance, and each one mirrors the wall from its own angle.
        float far = LINE - q.y, z = .055 / (far + .006); vec2 w = vec2((q.x - .5) * z * 26., z * 24.);
        float h = swell(w), hx = swell(w + vec2(.08, 0.)) - h, hy = swell(w + vec2(0., .08)) - h; vec2 n = vec2(hx, hy) * 12.;
        float soft = min(1., far * 30.);
        vec2 m = vec2(q.x + n.x * .012 * soft, LINE + .004 + far * (1.5 + n.y * .55) + abs(n.y) * .03 * soft);
        vec3 mirror = house(clamp(m, vec2(.002, LINE + .004), vec2(.998)), .6 + far * 5.);
        vec3 deep = house(vec2(q.x, .1), 7.) * vec3(.62, .78, .8);
        float f = mix(.42, .93, exp(-far * 5.)) * (.86 + n.y * .34);
        col = mix(deep, mirror, clamp(f, 0., 1.));
        float sun = smoothstep(15., 12., uHour) * smoothstep(8., 11., uHour); col += pow(max(h * 1.32 + n.y * .06, 0.), 16.) * sun * vec3(1., .98, .9) * .9;
        float glow = smoothstep(17.5, 19.4, uHour) * smoothstep(21., 19.8, uHour); col += pow(max(h * 1.26, 0.), 14.) * glow * vec3(1., .5, .3) * .7 * smoothstep(.62, .0, abs(q.x - .1));
      }
    }
    if (uInside > 0.) {
      vec2 c = vec2(.555, .5), r = (vUv - .5) * k / 1.03 + vec2(mix(.5, .53, step(uAspect, 1.)), .5);
      r = travel(tRoomNear, r, c, uRoomPush, uLook * 1.6);
      vec3 room = texture2D(tRoom, r).rgb; float lamp = smoothstep(.35, .05, distance(r * vec2(1.78, 1.), vec2(.36, .43)));
      room *= 1. + lamp * (noise(vec2(uTime * 4., 3.)) - .5) * .12; room = mix(room, room * vec3(.8, .82, 1.02), .2 * smoothstep(.2, .0, abs(r.x - .66)));
      col = mix(col, room, uInside);
      col += vec3(1., .62, .28) * sin(uInside * 3.14159) * .35;
    }
    col = pow(max(col, 0.), vec3(1.03)) * mix(vec3(1.), vec3(1.05, 1., .95), .6);
    gl_FragColor = vec4(col, 1.);
  }`;

export async function mountLongDusk({ canvas, track, screen, progress }: FilmContext) {
  let aspect = 1;
  const stage = createStage(canvas, { bloom: { strength: 0.22, radius: 0.75, threshold: 0.72 }, vignette: 0.34, grain: 0.025, onResize: (w, h) => { aspect = w / h; } });
  const { renderer, scene, camera } = stage;
  let n = 0;
  const step = <T,>(p: Promise<T>) => p.then((v) => { progress(++n / 8); return v; });
  const [dawn, noon, dusk, night, room, near, roomNear] = await Promise.all([
    ...["dawn", "noon", "dusk", "night", "room"].map((f) => step(loadTexture(`${ASSETS}/${f}.webp`, renderer))),
    step(loadDepth(`${ASSETS}/house.bin`)), step(loadDepth(`${ASSETS}/room.bin`)),
  ]);
  const uniforms = {
    tDawn: { value: dawn }, tNoon: { value: noon }, tDusk: { value: dusk }, tNight: { value: night }, tRoom: { value: room }, tNear: { value: near }, tRoomNear: { value: roomNear },
    uTime: { value: 0 }, uHour: { value: 6 }, uPush: { value: 0 }, uInside: { value: 0 }, uRoomPush: { value: 0 }, uAspect: { value: 1 }, uZoom: { value: 1.03 },
    uCentre: { value: new THREE.Vector2(0.5, 0.5) }, uLook: { value: new THREE.Vector2() },
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: FRAG, depthTest: false }));
  quad.frustumCulled = false;
  scene.add(quad);
  for (const t of [dawn, noon, dusk, night, room]) renderer.initTexture(t);
  const beats = createBeats(screen);
  stage.resize();

  const reel = createReel({
    track, ease: 190,
    onFrame(r, dt) {
      const { p, still, time } = r;
      const tall = aspect < 1;
      uniforms.uTime.value = time;
      uniforms.uHour.value = keys(HOURS, p);
      uniforms.uAspect.value = aspect;
      uniforms.uPush.value = keys([[0, 0.02], [0.4, 0.07], [0.64, 0.16], [0.72, 0.2], [0.86, 0.8]], p);
      uniforms.uInside.value = smooth(0.8, 0.86, p);
      uniforms.uRoomPush.value = keys([[0.8, -0.03], [1, 0.13]], p);
      uniforms.uLook.value.set(still ? 0 : r.pointer.x * 0.006 + (p - 0.4) * 0.02, still ? 0 : r.pointer.y * 0.003);
      // On a phone the picture is far wider than the screen, so the camera drifts along the quay instead.
      uniforms.uCentre.value.set(tall ? keys([[0, 0.38], [0.3, 0.46], [0.6, 0.62], [0.72, 0.5575], [1, 0.5575]], p) : 0.5, 0.5);
      uniforms.uZoom.value = 1.035;
      if (stage.bloom) stage.bloom.strength = keys([[0, 0.08], [0.3, 0.03], [0.5, 0.12], [0.7, 0.26], [1, 0.2]], p);
      beats.update(p, still);
      stage.render(time, dt);
    },
  });
  progress(1);
  return () => { reel.destroy(); beats.destroy(); stage.dispose(); };
}

import * as THREE from "three";
import { loadTexture, type Stage } from "./stage";

/**
 * Walks a camera through still pictures.
 *
 * Every plate is a picture plus a depth map. Each pixel is pushed back to its real distance, so when the
 * camera moves the near things slide past the far things, the way they do in a filmed dolly shot. The next
 * plate hangs behind the doorway of the current one, and the doorway is cut open as the camera reaches it.
 */
export type Door = {
  /** Doorway in picture coordinates: left, top, right, bottom, from 0 to 1. */
  rect: [number, number, number, number];
  /** "slide" parts the leaf like a pocket door, "melt" dissolves it (for doorways that are already open). */
  kind: "slide" | "melt";
  /** Distance from the camera to the door, in metres. Measured from the depth map when left out. */
  distance?: number;
  /** Metres between the next viewpoint and this door. Raise it when the wall around the door is not flat. */
  lead?: number;
  /** Metres before the next viewpoint where this plate starts and ends its fade. */
  fade?: [number, number];
};

export type Plate = {
  image: string;
  /** Uint16 file holding 1 / distance for each point of a DEPTH_W by DEPTH_H grid. See `scale`. */
  depth: string;
  /** What the largest value in the depth file stands for, in 1 / metres. */
  scale: number;
  door?: Door;
  /** Vertical centre of the lens in the picture, 0 top to 1 bottom. */
  horizon?: number;
};

export const DEPTH_W = 640;
export const DEPTH_H = 360;
const FOV = 50;
const TAN = Math.tan((FOV * Math.PI) / 360);
const RATIO = 16 / 9;
/** How far the picture is mirrored past its own edges, so a turn of the head never shows a border. */
const MARGIN = 0.22;

const vertexShader = `
  uniform sampler2D uDepth; uniform float uScale, uHorizon;
  varying vec2 vUv; varying vec3 vPos;
  vec2 mirror(vec2 p){ return 1.0 - abs(1.0 - mod(p, 2.0)); }
  float inv(vec2 p){ return max(texture2D(uDepth, mirror(p)).r * uScale, 0.012); }
  void main(){
    vUv = uv;
    float d = inv(uv);
    float z = 1.0 / d;
    vec3 ray = vec3((uv.x - 0.5) * 2.0 * ${(TAN * RATIO).toFixed(6)}, (uv.y - (1.0 - uHorizon)) * 2.0 * ${TAN.toFixed(6)}, -1.0);
    vPos = ray * z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(vPos, 1.0);
  }`;

const fragmentShader = `
  uniform sampler2D uMap; uniform vec4 uDoor; uniform float uOpen, uKind, uFade, uGlow, uAt, uHorizon, uFire, uTime; uniform vec3 uTint, uEye;
  varying vec2 vUv; varying vec3 vPos;
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  void main(){
    // Anything of this room that lies behind its own open doorway would show through the hole, so drop it.
    if (uOpen > 0.02 && -vPos.z > uAt + 0.12) {
      vec3 q = mix(uEye, vPos, (uAt + uEye.z) / max(uEye.z - vPos.z, 0.001));
      vec2 s = vec2(q.x / (uAt * ${(2 * TAN * RATIO).toFixed(6)}) + 0.5, q.y / (uAt * ${(2 * TAN).toFixed(6)}) + 1.0 - uHorizon);
      if (s.x > uDoor.x && s.x < uDoor.z && s.y > uDoor.y && s.y < uDoor.w) discard;
    }
    vec2 p = vUv;
    vec2 lo = uDoor.xy, hi = uDoor.zw;
    float inside = step(lo.x, p.x) * step(p.x, hi.x) * step(lo.y, p.y) * step(p.y, hi.y);
    float alpha = 1.0;
    if (inside > 0.5 && uOpen > 0.0) {
      if (uKind < 0.5) {
        // Pocket door: the leaf slides into the wall, so its picture moves with it.
        p.x += (hi.x - lo.x) * uOpen;
        if (p.x > hi.x) discard;
      } else {
        vec2 q = (p - lo) / (hi - lo);
        float edge = min(min(q.x, 1.0 - q.x) * (hi.x - lo.x), (1.0 - q.y) * (hi.y - lo.y)) * 22.0;
        alpha = 1.0 - uOpen * smoothstep(0.0, 0.35, edge);
      }
    }
    vec4 c = texture2D(uMap, p);
    if (uFire > 0.0) {
      // Flames in the picture come alive: bright orange areas are pushed upwards by moving noise.
      vec2 q = p * vec2(16.0, 9.0);
      float n = noise(q * 1.6 - vec2(0.0, uTime * 3.4)) + noise(q * 3.7 - vec2(uTime * 0.6, uTime * 6.0)) * 0.5 - 0.75;
      float hot = smoothstep(0.52, 0.95, c.r) * smoothstep(0.75, 0.25, c.b) * smoothstep(0.16, 0.45, c.g);
      vec4 m = texture2D(uMap, p + vec2(n * 0.010, -abs(n) * 0.022) * hot * uFire);
      c.rgb = mix(c.rgb, m.rgb, hot);
      c.rgb *= 1.0 + uFire * hot * (0.55 * n + 0.18);
      c.rgb *= 1.0 + uFire * 0.07 * (noise(vec2(uTime * 7.0, 3.0)) - 0.5);
    }
    alpha *= c.a;
    if (alpha < 0.01) discard;
    vec3 col = c.rgb * uTint;
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col += col * smoothstep(0.55, 1.0, lum) * uGlow;
    // A flame that is half gone should glow orange, not turn grey.
    if (uFire > 0.0) col = mix(col, col * vec3(1.6, 0.62, 0.12), smoothstep(0.95, 0.3, alpha));
    gl_FragColor = vec4(col, alpha * uFade);
  }`;

type Room = { scene: THREE.Scene; x: number; mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; doorAt: number; origin: number; door?: Door; plate: Plate };

export type DepthWalk = {
  /** World distance from the first camera position to each plate's own viewpoint, then to the end. */
  stops: number[];
  rooms: Room[];
  /** Hangs an object in a room, at a picture position (0 to 1) and a distance in metres. Returns the size of the whole picture there. */
  hang: (index: number, object: THREE.Object3D, u: number, v: number, distance: number) => { width: number; height: number };
  /** Fits the lens to the window so a plate covers it, and returns the vertical field of view. */
  fit: () => void;
  /** Places the camera `z` metres down the walk. Returns the index of the room it stands in. */
  move: (z: number, look?: { x?: number; y?: number; yaw?: number; pitch?: number; roll?: number }) => number;
  /** Opens the door of one room, 0 shut to 1 open. */
  open: (index: number, amount: number) => void;
  /** Draws every visible room from the farthest to the nearest. `outside` is drawn first, behind the windows. */
  draw: (outside?: { scene: THREE.Scene; from: number }) => void;
};

function grid() {
  const cols = 420, rows = 236;
  const n = (cols + 1) * (rows + 1);
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), index = new Uint32Array(cols * rows * 6);
  for (let y = 0, i = 0; y <= rows; y++) for (let x = 0; x <= cols; x++, i++) {
    uv[i * 2] = -MARGIN + (x / cols) * (1 + 2 * MARGIN);
    uv[i * 2 + 1] = -MARGIN + (y / rows) * (1 + 2 * MARGIN);
  }
  for (let y = 0, k = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const a = y * (cols + 1) + x, b = a + 1, c = a + cols + 1, d = c + 1;
    index.set([a, b, d, a, d, c], k);
    k += 6;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

export async function createDepthWalk(stage: Stage, plates: Plate[], onProgress?: (n: number) => void): Promise<DepthWalk> {
  const geometry = grid();
  let done = 0;
  const parts = await Promise.all(plates.map(async (plate) => {
    const [map, raw] = await Promise.all([
      loadTexture(plate.image, stage.renderer, THREE.MirroredRepeatWrapping),
      fetch(plate.depth).then((r) => { if (!r.ok) throw new Error(`${plate.depth}: ${r.status}`); return r.arrayBuffer(); }),
    ]);
    const ints = new Uint16Array(raw);
    const half = new Uint16Array(ints.length);
    for (let i = 0; i < ints.length; i++) half[i] = THREE.DataUtils.toHalfFloat(ints[i] / 65535);
    const depth = new THREE.DataTexture(half, DEPTH_W, DEPTH_H, THREE.RedFormat, THREE.HalfFloatType);
    depth.minFilter = depth.magFilter = THREE.LinearFilter;
    depth.needsUpdate = true;
    onProgress?.(++done / plates.length);
    return { plate, map, depth, ints };
  }));

  let origin = 0;
  let side = 0;
  const stops: number[] = [];
  const rooms = parts.map(({ plate, map, depth, ints }): Room => {
    const door = plate.door;
    const horizon = plate.horizon ?? 0.5;
    let doorAt = Infinity;
    if (door) {
      const [l, t, r, b] = door.rect;
      const x = Math.round(((l + r) / 2) * DEPTH_W);
      const y = Math.round((1 - (t + (b - t) * 0.6)) * DEPTH_H);
      doorAt = door.distance ?? 1 / Math.max(0.02, (ints[y * DEPTH_W + x] / 65535) * plate.scale);
    }
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, transparent: true, side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: map }, uDepth: { value: depth }, uScale: { value: plate.scale }, uHorizon: { value: horizon },
        uDoor: { value: door ? new THREE.Vector4(door.rect[0], 1 - door.rect[3], door.rect[2], 1 - door.rect[1]) : new THREE.Vector4(2, 2, 3, 3) },
        uOpen: { value: 0 }, uKind: { value: door?.kind === "melt" ? 1 : 0 }, uFade: { value: 1 }, uGlow: { value: 0.18 },
        uTint: { value: new THREE.Color(1, 1, 1) }, uAt: { value: Number.isFinite(doorAt) ? doorAt : 1e6 }, uEye: { value: new THREE.Vector3() },
        uFire: { value: 0 }, uTime: { value: 0 },
      },
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.position.set(side, 0, -origin);
    const scene = new THREE.Scene();
    scene.add(mesh);
    const room = { scene, x: side, mesh, doorAt, origin, door, plate };
    stops.push(origin);
    if (door) {
      // The next viewpoint sits where the door frame has just left the screen, which hides the join.
      const half = ((door.rect[2] - door.rect[0]) / 2) * 2 * TAN * RATIO * doorAt;
      side += ((door.rect[0] + door.rect[2]) / 2 - 0.5) * 2 * TAN * RATIO * doorAt;
      origin += doorAt - (door.lead ?? Math.min(doorAt * 0.35, half / (TAN * RATIO)));
    }
    return room;
  });
  stops.push(origin);

  let at = 0;

  const fit = () => {
    const aspect = stage.width / stage.height;
    const tall = aspect < RATIO;
    // A touch tighter than the picture, so pointer drift has something to reveal.
    const t = (tall ? TAN : (TAN * RATIO) / aspect) * 0.94;
    stage.camera.fov = (Math.atan(t) * 360) / Math.PI;
    stage.camera.updateProjectionMatrix();
  };
  fit();

  return {
    stops, rooms, fit,
    hang(index, object, u, v, distance) {
      const room = rooms[index];
      const height = 2 * TAN * distance;
      const width = height * RATIO;
      object.position.set(room.x + (u - 0.5) * width, ((room.plate.horizon ?? 0.5) - v) * height, -room.origin - distance);
      room.scene.add(object);
      return { width, height };
    },
    move(z, look = {}) {
      stage.camera.rotation.set(look.pitch ?? 0, look.yaw ?? 0, look.roll ?? 0, "YXZ");
      at = 0;
      for (let i = 0; i < rooms.length; i++) if (z >= rooms[i].origin - 0.0001) at = i;
      const next = rooms[at + 1];
      // Doors are not always in the middle of the picture, so the path bends towards the next one.
      const bend = next ? THREE.MathUtils.smoothstep(z, rooms[at].origin, next.origin) * (next.x - rooms[at].x) : 0;
      const x = bend + (look.x ?? 0);
      stage.camera.position.set(rooms[at].x + x, look.y ?? 0, -z);
      rooms[at].mesh.material.uniforms.uEye.value.set(x, look.y ?? 0, rooms[at].origin - z);
      const [from, to] = rooms[at].door?.fade ?? [0.3, 0.02];
      rooms[at].mesh.material.uniforms.uFade.value = next ? THREE.MathUtils.smoothstep(next.origin - z, to, from) : 1;
      return at;
    },
    open(index, amount) {
      const u = rooms[index].mesh.material.uniforms;
      u.uOpen.value = amount;
    },
    draw(outside) {
      const { renderer, camera } = stage;
      const next = rooms[at + 1];
      const door = rooms[at].mesh.material.uniforms.uOpen.value as number;
      if (outside && at + 1 >= outside.from) renderer.render(outside.scene, camera);
      if (next && door > 0.001) { renderer.clearDepth(); renderer.render(next.scene, camera); }
      renderer.clearDepth();
      renderer.render(rooms[at].scene, camera);
    },
  };
}

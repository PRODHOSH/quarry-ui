import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp } from "@/lib/cinema/reel";
import { createSurfaces } from "@/lib/cinema/surfaces";
import { STICKERS, TERMINAL, THINGS } from "@/lib/nila-raman/data";

/** Size of the laptop: W wide, D deep. The hinge runs along the back edge. */
export const W = 3.2, D = 2.16, HINGE = new THREE.Vector3(0, 0.112, -D / 2 + 0.02);
const BLAST = { size: 512, bump: 0.12, code: `float high(vec2 u) { return .5 + (noise(u * 300., 300.) - .5) * .7; } vec3 tint(vec2 u, float h) { return vec3(.96 + (h - .5) * .05); } float rough(vec2 u, float h) { return .36 + (h - .5) * .12; }` };

function slab(w: number, d: number, h: number, r: number, bevel = 0.014) {
  const s = new THREE.Shape(), x = w / 2 - bevel, y = d / 2 - bevel;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 20 }).translate(0, 0, bevel);
}
const paint = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export function createLaptop(renderer: THREE.WebGLRenderer, small: boolean, sheets: THREE.Texture[], photos: THREE.Texture[]) {
  const root = new THREE.Group(), surfaces = createSurfaces(renderer, small), blast = surfaces.make(BLAST);
  const alu = new THREE.MeshPhysicalMaterial({ ...blast, color: 0xc7cad1, metalness: 1, roughness: 1 }), black = new THREE.MeshStandardMaterial({ color: 0x0d0d12, roughness: 0.55 }), rubber = new THREE.MeshStandardMaterial({ color: 0x16161c, roughness: 0.9 });
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0, to: THREE.Object3D = root) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; };

  mesh(slab(W, D, 0.092, 0.13).rotateX(-Math.PI / 2), alu, 0, 0.016, 0);
  for (const x of [-1.3, 1.3]) for (const z of [-0.85, 0.85]) mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 24), rubber, x, 0.01, z);
  // Ports on the left side.
  for (const z of [-0.8, -0.62]) mesh(new RoundedBoxGeometry(0.01, 0.022, 0.09, 3, 0.004), black, -W / 2 - 0.001, 0.062, z);

  // Keys, one by one, with their letters on a thin sheet just above.
  const rows = [["esc", ..."1234567890", "-", "=", "del"], ["tab", ..."QWERTYUIOP", "[", "]", "\\"], ["caps", ..."ASDFGHJKL", ";", "'", "enter"], ["shift", ..."ZXCVBNM", ",", ".", "/", "shift"]], P = 0.199, K = 0.176, Z = -0.72, keys: { x: number; z: number; w: number; t: string }[] = [];
  rows.forEach((row, j) => { const total = 14 * P, plain = row.length === 14 ? row.length : row.length - 2, wide = row.length === 14 ? P : (total - (row.length - 2) * P) / 2; let x = -total / 2; row.forEach((t, i) => { const w = row.length !== 14 && (i === 0 || i === row.length - 1) ? wide : P; keys.push({ x: x + w / 2, z: Z + j * P, w: w - (P - K), t }); x += w; }); void plain; });
  let x = -7 * P; for (const [t, n] of [["fn", 1], ["ctrl", 1], ["alt", 1], ["cmd", 1.3], [" ", 5.4], ["cmd", 1.3], ["alt", 1], ["<", 1], [">", 1]] as const) { const w = n * P * (14 / 14); keys.push({ x: x + w / 2, z: Z + 4 * P, w: w - (P - K), t }); x += w; }
  mesh(new THREE.PlaneGeometry(14 * P + 0.05, 5 * P + 0.04).rotateX(-Math.PI / 2), black, 0, 0.1085, Z + 2 * P).castShadow = false;
  mesh(mergeGeometries(keys.map((k) => new RoundedBoxGeometry(k.w, 0.022, K, 3, 0.009).translate(k.x, 0.1165, k.z)))!, new THREE.MeshStandardMaterial({ color: 0x1b1a22, roughness: 0.62 }));
  const letters = paint(1700, 620, (g) => { g.fillStyle = "#f1edff"; g.textAlign = "center"; g.textBaseline = "middle"; const s = 1700 / (14 * P); for (const k of keys) { g.font = `500 ${k.t.length > 1 ? 24 : 42}px ui-sans-serif, system-ui, sans-serif`; g.fillText(k.t, (k.x + 7 * P) * s, (k.z - Z + P / 2) * s); } });
  mesh(new THREE.PlaneGeometry(14 * P, (620 / 1700) * 14 * P).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: letters, transparent: true, depthWrite: false, color: 0xbdb8cc }), 0, 0.1282, Z - P / 2 + ((620 / 1700) * 14 * P) / 2).castShadow = false;
  mesh(new RoundedBoxGeometry(1.16, 0.004, 0.68, 3, 0.002), new THREE.MeshPhysicalMaterial({ color: 0xb4b7bf, metalness: 0.9, roughness: 0.28 }), 0, 0.1075, 0.66);

  /* Lid. Its own space starts at the hinge: +z runs to the front edge, +y is the outside. */
  const lid = new THREE.Group(); lid.position.copy(HINGE); root.add(lid);
  mesh(slab(W, D, 0.05, 0.13).rotateX(-Math.PI / 2), alu, 0, 0.0, D / 2 - 0.02, lid);
  mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.5, 24).rotateZ(Math.PI / 2), black, 0, -0.008, 0.0, lid);
  const screen = paint(1280, 800, () => {}), pen = (screen.image as HTMLCanvasElement).getContext("2d")!, SW = 3.0, SH = SW * 0.625;
  mesh(new RoundedBoxGeometry(W - 0.05, 0.004, D - 0.07, 3, 0.002), black, 0, -0.0015, D / 2 - 0.02, lid);
  const glass = mesh(new THREE.PlaneGeometry(SW, SH).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: screen, emissiveIntensity: 0, roughness: 0.3, envMapIntensity: 0.3 }), 0, -0.0046, D / 2 + 0.02, lid); glass.castShadow = false;
  // Seen from the front, the top of the picture is the far end of the lid.
  { const uv = glass.geometry.attributes.uv as THREE.BufferAttribute, p = glass.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / SW + 0.5, p.getZ(i) / SH + 0.5); }

  /* Stickers: thin vinyl that bends while it flies and goes flat when it lands. */
  const facing = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)));
  const bend = "float k = uCurl * 2.6 + .0001; float t = position.y + .5; vec3 transformed = vec3(position.x, sin(k * t) / k - .5, (1. - cos(k * t)) / k);";
  const stickers = STICKERS.map((s, i) => {
    const g = new THREE.PlaneGeometry(1, 1, 1, 20), uv = g.attributes.uv as THREE.BufferAttribute; for (let j = 0; j < uv.count; j++) uv.setXY(j, ((s.cell % 3) + uv.getX(j)) / 3, 1 - (Math.floor(s.cell / 3) + 1 - uv.getY(j)) / 2);
    const curl = { value: 0 }, m = new THREE.MeshPhysicalMaterial({ map: sheets[s.sheet - 1], alphaTest: 0.5, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.18, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 - i, polygonOffsetUnits: -2 - i });
    m.alphaToCoverage = true;
    m.onBeforeCompile = (q) => { q.uniforms.uCurl = curl; q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nuniform float uCurl;").replace("#include <begin_vertex>", bend).replace("#include <beginnormal_vertex>", "float nk = uCurl * 2.6 * (position.y + .5); vec3 objectNormal = vec3(0., -sin(nk), cos(nk));"); q.fragmentShader = q.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(.86, .85, .82);"); };
    m.customProgramCacheKey = () => "sticker";
    const depth = new THREE.MeshDepthMaterial({ map: sheets[s.sheet - 1], alphaTest: 0.5, side: THREE.DoubleSide }); depth.onBeforeCompile = (q) => { q.uniforms.uCurl = curl; q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nuniform float uCurl;").replace("#include <begin_vertex>", bend); };
    const o = new THREE.Mesh(g, m); o.customDepthMaterial = depth; o.castShadow = o.receiveShadow = true; o.scale.setScalar(s.size * W); lid.add(o);
    const home = new THREE.Vector3(-s.at[0] * W, 0.051 + i * 0.0006, D / 2 - 0.02 + s.at[1] * W);
    return { o, curl, home, turn: (s.turn * Math.PI) / 180 };
  });

  /* The three projects, as thick glossy prints. */
  const cards = THINGS.map((_, i) => {
    const g = slab(1.5, 1, 0.028, 0.05, 0.004), p = g.attributes.position, uv = g.attributes.uv as THREE.BufferAttribute; for (let j = 0; j < p.count; j++) uv.setXY(j, p.getX(j) / 1.5 + 0.5, p.getY(j) + 0.5);
    return mesh(g, new THREE.MeshPhysicalMaterial({ map: photos[i], roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.12 }));
  });

  /* A breadboard that blinks. It is on the desk because it always is. */
  const board = new THREE.Group(); board.position.set(2.45, 0, 0.35); board.rotation.y = -0.32; root.add(board);
  const holes = paint(1024, 560, (g) => { g.fillStyle = "#f3efe6"; g.fillRect(0, 0, 1024, 560); g.fillStyle = "#d9d3c6"; g.fillRect(0, 268, 1024, 24); g.fillStyle = "#e23a2e"; g.fillRect(30, 30, 964, 4); g.fillStyle = "#2a55d6"; g.fillRect(30, 526, 964, 4); g.fillStyle = "#3a352e"; for (let i = 0; i < 30; i++) for (const y of [52, 82, 128, 156, 184, 212, 240, 304, 332, 360, 388, 416, 462, 492]) g.fillRect(40 + i * 32.2, y, 11, 11); });
  const face = new THREE.MeshStandardMaterial({ map: holes, roughness: 0.6 }), plain = new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.6 });
  mesh(new RoundedBoxGeometry(1.3, 0.1, 0.71, 3, 0.012), plain, 0, 0.05, 0, board); mesh(new THREE.PlaneGeometry(1.27, 0.69).rotateX(-Math.PI / 2), face, 0, 0.1008, 0, board).castShadow = false;
  const pcb = mesh(new RoundedBoxGeometry(0.5, 0.022, 0.24, 2, 0.006), new THREE.MeshPhysicalMaterial({ color: 0x0c6b3f, roughness: 0.35, clearcoat: 0.6 }), -0.3, 0.15, 0, board); mesh(new RoundedBoxGeometry(0.12, 0.02, 0.12, 2, 0.004), black, 0.03, 0.02, 0, pcb); mesh(new RoundedBoxGeometry(0.09, 0.035, 0.08, 2, 0.008), new THREE.MeshStandardMaterial({ color: 0xcfd2d6, metalness: 1, roughness: 0.3 }), -0.225, 0.025, 0, pcb);
  const buzzer = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.1, 32), black, 0.42, 0.15, -0.14, board); mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.004, 16), rubber, 0, 0.052, 0, buzzer);
  const leds = [0xff2d2d, 0xffc21a, 0x22e07a].map((c, i) => { const m = new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: 0.2, transparent: true, opacity: 0.9 }), g = mergeGeometries([new THREE.CylinderGeometry(0.03, 0.03, 0.05, 20).toNonIndexed(), new THREE.SphereGeometry(0.03, 20, 12, 0, 6.3, 0, Math.PI / 2).translate(0, 0.025, 0).toNonIndexed()])!; mesh(g, m, 0.18 + i * 0.13, 0.2, 0.16, board); mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 6), new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 1, roughness: 0.3 }), 0.18 + i * 0.13, 0.14, 0.16, board); return m; });
  const cable = (pts: number[][], r: number, color: number, to: THREE.Object3D) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...(p as [number, number, number])))), 60, r, 10), new THREE.MeshStandardMaterial({ color, roughness: 0.55 }), 0, 0, 0, to);
  ([[0xe23a2e, -0.42, 0.24, 0.18], [0xffc21a, -0.24, 0.27, 0.31], [0x2a55d6, -0.12, 0.24, 0.44], [0x1a9d5a, -0.36, -0.24, 0.42]] as const).forEach(([c, a, z, b], i) => cable([[a, 0.09, z], [a + 0.02, 0.24 + i * 0.03, z], [(a + b) / 2, 0.34 + i * 0.035, z * 0.6], [b, 0.24, z * 0.4 - 0.05], [b, 0.09, z * 0.4 - 0.05]], 0.0125, c, board));
  cable([[1.86, 0.15, 0.17], [1.72, 0.12, 0.1], [1.9, 0.03, -0.35], [2.5, 0.024, -0.75], [2.2, 0.024, -1.25], [1.86, 0.04, -0.98], [W / 2 + 0.12, 0.062, -0.7], [W / 2, 0.062, -0.7]], 0.021, 0x1c1033, root); mesh(new RoundedBoxGeometry(0.17, 0.045, 0.1, 3, 0.012), black, W / 2 + 0.07, 0.062, -0.7);

  let written = -2; const mono = "ui-monospace, 'SF Mono', Menlo, monospace", total = TERMINAL.join("\n").length;
  const write = (n: number, caret: boolean) => {
    const id = n * 2 + (caret ? 1 : 0); if (id === written) return; written = id;
    pen.fillStyle = "#150a2b"; pen.fillRect(0, 0, 1280, 800); pen.font = `600 50px ${mono}`; let left = n, y = 104, cx = 72;
    for (const line of TERMINAL) { if (left < 0) break; const t = line.slice(0, left); pen.fillStyle = line.startsWith("$") ? "#7dffb0" : line === "beep" ? "#ffcf3f" : "#efe6ff"; pen.fillText(t, 72, y); cx = 72 + pen.measureText(t).width; left -= line.length + 1; if (left < 0) break; y += 74; }
    if (caret) { pen.fillStyle = "#efe6ff"; pen.fillRect(cx + 8, y - 42, 26, 52); } screen.needsUpdate = true;
  };
  const from = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e = new THREE.Euler();
  return {
    root, lid, glass,
    /** Stickers from 0 to 12, how far the lid is open (degrees), typing and cards from 0 to 1. */
    update(stuck: number, open: number, typed: number, out: number, spots: number[][], time: number, still: boolean) {
      lid.rotation.x = (-open * Math.PI) / 180;
      stickers.forEach((s, i) => { const u = clamp(stuck - i); s.o.visible = u > 0; const f = 1 - Math.pow(1 - clamp(u / 0.75), 2.4), slap = clamp((u - 0.62) / 0.38); s.curl.value = (1 - slap) * (1 - slap) * 0.95; s.o.position.set(s.home.x + (1 - f) * (i % 2 ? 2.4 : -2.4), s.home.y + (1 - f) * 2.6 + (1 - slap) * 0.1, s.home.z + (1 - f) * 1.6); s.o.quaternion.copy(facing).multiply(q0.setFromEuler(e.set((1 - f) * 0.9, (1 - f) * (i % 2 ? 1.2 : -1.2), s.turn + (1 - f) * 2.2))); });
      const g = glass.material as THREE.MeshPhysicalMaterial; g.emissiveIntensity = clamp((open - 30) / 50) * 1.15; write(Math.round(typed * total), still || Math.floor(time * 1.9) % 2 === 0);
      root.updateMatrixWorld(); glass.getWorldPosition(from); lid.getWorldQuaternion(q0); q0.multiply(q1.setFromEuler(e.set(Math.PI / 2, 0, 0)));
      cards.forEach((c, i) => { const u = clamp(out * 1.5 - i * 0.25), k = u * u * (3 - 2 * u), [x2, y2, z2, r2] = spots[i]; c.visible = u > 0.001; c.position.set(from.x * (1 - k) + x2 * k, from.y * (1 - k) + y2 * k + Math.sin(k * Math.PI) * 0.22 + (still ? 0 : Math.sin(time * 1.1 + i * 2) * 0.022 * k), from.z * (1 - k) + z2 * k + 0.02); c.quaternion.copy(q0).slerp(q1.setFromEuler(e.set(-0.08, r2, (i - 1) * -0.045)), k); c.scale.setScalar(0.12 + 0.88 * k); });
      leds.forEach((l, i) => { const on = still ? i === 2 : Math.sin(time * (3.1 + i * 1.3) + i * 2) > 0.2; l.emissiveIntensity = on ? 5 : 0.1; });
    },
    dispose() { surfaces.dispose(); screen.dispose(); letters.dispose(); holes.dispose(); },
  };
}

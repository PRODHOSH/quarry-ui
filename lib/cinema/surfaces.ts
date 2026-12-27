import * as THREE from "three";

/** Noise that repeats without a seam. `p` must run from 0 to `per` across the tile. */
const NOISE = /* glsl */ `
  float hash(vec2 p, float per) { p = mod(p, per); vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p, float per) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.);
    return mix(mix(hash(i, per), hash(i + vec2(1, 0), per), f.x), mix(hash(i + vec2(0, 1), per), hash(i + vec2(1, 1), per), f.x), f.y); }
  float fbm(vec2 p, float per, int oct) { float a = .5, s = 0., n = 0.; for (int i = 0; i < 8; i++) { if (i >= oct) break; s += a * noise(p, per); n += a; p *= 2.; per *= 2.; a *= .5; } return s / n; }
  // Nearest cell: distance to the closest point, to the second closest, and a random number for the cell.
  vec3 cell(vec2 p, float per) { vec2 i = floor(p), f = fract(p); float a = 9., b = 9., id = 0.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = i + g; vec2 o = vec2(hash(c, per), hash(c + 37.2, per)); float d = length(g + o - f); if (d < a) { b = a; a = d; id = hash(c + 11.7, per); } else if (d < b) b = d; }
    return vec3(a, b, id); }
`;

export type SurfaceRecipe = {
  /** GLSL with three functions over u from 0 to 1: float high(vec2 u), vec3 tint(vec2 u, float h), float rough(vec2 u, float h). */
  code: string;
  size?: number;
  /** How strong the bumps are. */
  bump?: number;
};
export type Surface = { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture; aoMap: THREE.Texture };

/**
 * Makes real materials out of noise, on the graphics card, with no picture files: colour, bumps (normal map),
 * roughness and the soft dark in the gaps (ambient occlusion). Every tile repeats without a seam.
 */
export function createSurfaces(renderer: THREE.WebGLRenderer, small = false) {
  const targets: THREE.WebGLRenderTarget[] = [];
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const scene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  scene.add(quad);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  return {
    make({ code, size = 1024, bump = 1 }: SurfaceRecipe): Surface {
      const n = small ? size / 2 : size;
      const draw = (main: string, type: THREE.TextureDataType) => {
        const rt = new THREE.WebGLRenderTarget(n, n, { type, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: aniso });
        const m = new THREE.ShaderMaterial({
          depthTest: false, uniforms: { uPx: { value: 1 / size }, uBump: { value: bump } },
          vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
          fragmentShader: `precision highp float; varying vec2 vUv; uniform float uPx, uBump; ${NOISE}\n${code}\nvoid main() { vec2 u = vUv; ${main} }`,
        });
        quad.material = m;
        const old = renderer.getRenderTarget();
        renderer.setRenderTarget(rt);
        renderer.render(scene, camera);
        renderer.setRenderTarget(old);
        m.dispose();
        targets.push(rt);
        return rt.texture;
      };
      const map = draw("gl_FragColor = vec4(tint(u, high(u)), 1.);", THREE.HalfFloatType);
      const normalMap = draw("float x = high(u + vec2(uPx, 0.)) - high(u - vec2(uPx, 0.)), y = high(u + vec2(0., uPx)) - high(u - vec2(0., uPx)); gl_FragColor = vec4(normalize(vec3(-x * uBump * 5., -y * uBump * 5., 1.)) * .5 + .5, 1.);", THREE.UnsignedByteType);
      const orm = draw("float h = high(u), s = 0.; for (int i = 0; i < 8; i++) { float a = float(i) * .785; s += high(u + vec2(cos(a), sin(a)) * uPx * 5.); } gl_FragColor = vec4(clamp(1. - (s / 8. - h) * 1.6 * uBump, .25, 1.), clamp(rough(u, h), .03, 1.), 0., 1.);", THREE.UnsignedByteType);
      return { map, normalMap, roughnessMap: orm, aoMap: orm };
    },
    dispose() { for (const t of targets) t.dispose(); quad.geometry.dispose(); },
  };
}

/** A lit material from a surface. `weather` adds large, slow stains in world space, so a big wall never shows the tile repeating. */
export function solid(surface: Surface, options: THREE.MeshStandardMaterialParameters & { weather?: number } = {}) {
  const { weather = 0.16, ...rest } = options;
  const m = new THREE.MeshStandardMaterial({ ...surface, roughness: 1, metalness: 0, ...rest });
  if (weather) {
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPlace;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPlace = (modelMatrix * vec4(position, 1.)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vPlace;
        float wh(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float wn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(wh(i), wh(i + vec3(1,0,0)), f.x), mix(wh(i + vec3(0,1,0)), wh(i + vec3(1,1,0)), f.x), f.y), mix(mix(wh(i + vec3(0,0,1)), wh(i + vec3(1,0,1)), f.x), mix(wh(i + vec3(0,1,1)), wh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace("#include <map_fragment>", `#include <map_fragment>\nfloat stain = wn(vPlace * .55) * .5 + wn(vPlace * vec3(2.6, .7, 2.6) + 7.) * .32 + wn(vPlace * 6.) * .18; diffuseColor.rgb *= 1. + (stain - .52) * ${(weather * 2).toFixed(3)};`);
    };
    m.customProgramCacheKey = () => `weather${weather}`;
  }
  return m;
}

/** Texture coordinates from the shape itself, as if the material were projected from six sides. `size` is how big one tile is. */
export function boxUV(geometry: THREE.BufferGeometry, size = 1) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    b.cross(c);
    const x = Math.abs(b.x), y = Math.abs(b.y), z = Math.abs(b.z);
    for (let k = i; k < i + 3; k++) {
      a.fromBufferAttribute(p, k);
      uv[k * 2] = (x > y && x > z ? a.z : a.x) / size;
      uv[k * 2 + 1] = (y >= x && y >= z ? a.z : a.y) / size;
    }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Ready recipes. Copy one and change the colours to make your own. */
export const RECIPES = {
  brick: {
    bump: 0.9,
    code: `
      vec3 lay(vec2 u) { vec2 q = vec2(u.x * 12., u.y * 36.); float row = floor(q.y); q.x += .5 * mod(row, 2.); return vec3(floor(q.x), row, 0.); }
      float gap(vec2 u) { vec2 q = vec2(u.x * 12., u.y * 36.); q.x += .5 * mod(floor(q.y), 2.); vec2 f = fract(q); return min(min(f.x, 1. - f.x) * 2.9, min(f.y, 1. - f.y)) + (fbm(u * 60., 60., 3) - .5) * .13; }
      float high(vec2 u) { vec3 id = lay(u); float r = hash(vec2(mod(id.x, 12.), id.y) + 3., 97.); float b = smoothstep(.07, .2, gap(u)); return b * (.62 + r * .16 + fbm(u * 48. + r * 9., 48., 4) * .26) + (1. - b) * fbm(u * 160., 160., 2) * .16; }
      vec3 tint(vec2 u, float h) { vec3 id = lay(u); float r = hash(vec2(mod(id.x, 12.), id.y) + 3., 97.), s = hash(vec2(mod(id.x, 12.), id.y) + 19., 97.);
        vec3 c = mix(vec3(.50, .30, .205), vec3(.62, .43, .31), r); c = mix(c, vec3(.36, .20, .145), step(.86, s)); c *= .78 + .42 * fbm(u * 40. + s * 7., 40., 4);
        return mix(vec3(.56, .52, .45) * (.8 + .3 * fbm(u * 90., 90., 3)), c, smoothstep(.07, .18, gap(u))); }
      float rough(vec2 u, float h) { return .82 + .16 * fbm(u * 40., 40., 3); }`,
  },
  concrete: {
    bump: 0.55,
    code: `
      float pore(vec2 u) { vec3 c = cell(u * 46., 46.); return smoothstep(.17, .05, c.x) * step(.78, c.z); }
      float board(vec2 u) { float x = fract(u.y * 6.); return smoothstep(.0, .012, x) * smoothstep(1., .988, x); }
      float high(vec2 u) { return .5 + (fbm(u * 6., 6., 6) - .5) * .5 + (fbm(vec2(u.x * 6., u.y * 60.), 60., 2) - .5) * .08 - pore(u) * .4 - (1. - board(u)) * .22; }
      vec3 tint(vec2 u, float h) { return vec3(.56, .54, .5) * (.74 + .4 * fbm(u * 5., 5., 6)) * (1. - pore(u) * .4) * (.86 + .14 * board(u)); }
      float rough(vec2 u, float h) { return .72 + .24 * fbm(u * 12., 12., 4); }`,
  },
  plaster: {
    bump: 0.4,
    code: `
      float high(vec2 u) { return fbm(u * 9. + fbm(u * 4., 4., 3) * 1.2, 9., 6) * .7 + fbm(u * 80., 80., 2) * .2; }
      vec3 tint(vec2 u, float h) { return vec3(.86, .82, .75) * (.86 + .2 * fbm(u * 5., 5., 5)); }
      float rough(vec2 u, float h) { return .86 + .1 * h; }`,
  },
  setts: {
    bump: 1.1,
    code: `
      vec2 at(vec2 u) { vec2 q = u * 10.; q.x += .5 * mod(floor(q.y), 2.); return q; }
      float gap(vec2 u) { vec2 f = fract(at(u)); return min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)) + (fbm(u * 30., 30., 3) - .5) * .1; }
      float id(vec2 u) { vec2 q = floor(at(u)); return hash(vec2(mod(q.x, 10.), q.y) + 5., 61.); }
      float high(vec2 u) { float b = smoothstep(.02, .2, gap(u)); return b * (.6 + id(u) * .2 + fbm(u * 50., 50., 4) * .24); }
      vec3 tint(vec2 u, float h) { float r = id(u); vec3 c = mix(vec3(.42, .4, .37), vec3(.6, .57, .52), r) * (.72 + .5 * fbm(u * 70., 70., 4)); return mix(vec3(.2, .19, .15), c, smoothstep(.03, .12, gap(u))); }
      float rough(vec2 u, float h) { return .62 + .3 * fbm(u * 30., 30., 3); }`,
  },
  asphalt: {
    bump: 0.8,
    code: `
      float high(vec2 u) { vec3 c = cell(u * 90., 90.); return (1. - c.x) * .5 + fbm(u * 8., 8., 4) * .4; }
      vec3 tint(vec2 u, float h) { vec3 c = cell(u * 90., 90.); return mix(vec3(.075), vec3(.2, .195, .19), c.z * c.z) * (.75 + .5 * fbm(u * 6., 6., 4)); }
      float rough(vec2 u, float h) { return .7 + .25 * fbm(u * 7., 7., 4); }`,
  },
  planks: {
    bump: 0.5,
    code: `
      vec2 at(vec2 u) { float row = floor(u.y * 8.); return vec2(u.x * 2. + hash(vec2(row, 3.), 31.), u.y * 8.); }
      float gap(vec2 u) { vec2 f = fract(at(u)); return min(min(f.x, 1. - f.x) * 5., min(f.y, 1. - f.y)); }
      float id(vec2 u) { vec2 q = floor(at(u)); return hash(vec2(mod(q.x, 2.), q.y) + 7., 53.); }
      float grain(vec2 u) { float r = id(u); return fbm(vec2(u.x * 6. + r * 5., u.y * 130.) + vec2(0., fbm(u * 6., 6., 3) * 9.), 130., 4); }
      float high(vec2 u) { return smoothstep(.005, .035, gap(u)) * (.7 + grain(u) * .3); }
      vec3 tint(vec2 u, float h) { vec3 c = mix(vec3(.45, .27, .13), vec3(.62, .41, .22), id(u)); return c * (.62 + .6 * grain(u)) * (.35 + .65 * smoothstep(.0, .03, gap(u))); }
      float rough(vec2 u, float h) { return .42 + .3 * grain(u); }`,
  },
  soil: {
    bump: 1,
    code: `
      float high(vec2 u) { return fbm(u * 14., 14., 6) * .7 + fbm(u * 90., 90., 2) * .3; }
      vec3 tint(vec2 u, float h) { return mix(vec3(.07, .085, .03), vec3(.16, .19, .065), fbm(u * 9., 9., 5)) * (.6 + .7 * h); }
      float rough(vec2 u, float h) { return .95; }`,
  },
  metal: {
    bump: 0.25,
    code: `
      float high(vec2 u) { return fbm(vec2(u.x * 3., u.y * 200.), 200., 3) * .4 + fbm(u * 20., 20., 4) * .3; }
      vec3 tint(vec2 u, float h) { return vec3(.72) * (.86 + .2 * fbm(vec2(u.x * 3., u.y * 160.), 160., 3)); }
      float rough(vec2 u, float h) { return .3 + .22 * fbm(vec2(u.x * 4., u.y * 120.), 120., 3); }`,
  },
} satisfies Record<string, SurfaceRecipe>;

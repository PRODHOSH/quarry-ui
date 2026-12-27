import * as THREE from "three";

/** Sky colours by the height of the sun in degrees: overhead, horizon, around the sun, sunlight, strength of the sunlight. */
const HOURS = [
  [-14, 0x040813, 0x0c1626, 0x101c30, 0x8fa8d8, 0.34], [-6, 0x101d40, 0x4c5272, 0x7a5a68, 0x9aa4d0, 0.3], [-1, 0x2c477c, 0xc9a090, 0xff8a50, 0xff9a62, 0.9],
  [4, 0x3c69a6, 0xecc3a0, 0xffa75c, 0xffa566, 3.6], [14, 0x3a78be, 0xc9d9e2, 0xffe2b8, 0xffd9ae, 5.2], [60, 0x2766b8, 0xb4cfe4, 0xfff4e2, 0xfff1de, 6.2],
] as const;

/**
 * A sky with real volume in its clouds, drawn into a panorama. The same panorama lights the scene, so walls pick up
 * blue from above and warmth from the horizon, and windows reflect the clouds that are really there.
 */
export function createSky(renderer: THREE.WebGLRenderer, { small = false, cover = 0.5, ground = 0x6b6655 as THREE.ColorRepresentation } = {}) {
  const w = small ? 768 : 1280;
  const pano = new THREE.WebGLRenderTarget(w, w / 2, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping });
  pano.texture.mapping = THREE.EquirectangularReflectionMapping;
  const u = {
    uSun: { value: new THREE.Vector3(0, 1, 0) }, uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uLight: { value: new THREE.Color() },
    uGround: { value: new THREE.Color(ground) }, uPower: { value: 1 }, uCover: { value: cover }, uWind: { value: 0 }, uNight: { value: 0 }, uSteps: { value: small ? 9 : 16 },
  };
  const paint = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: u,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: /* glsl */ `precision highp float; varying vec2 vUv;
      uniform vec3 uSun, uTop, uLow, uGlow, uLight, uGround; uniform float uPower, uCover, uWind, uNight; uniform int uSteps;
      float h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
      float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float cloud(vec3 p) { p.x += uWind; float big = n3(p * .38 + 4.) * .62 + n3(p * .9) * .26; float d = big + n3(p * 2.1) * .13 + n3(p * 4.7) * .065 + n3(p * 10.) * .03; float y = (p.y - 2.) / 1.5; d *= smoothstep(0., .22, y) * smoothstep(1., .45, y); return smoothstep(1. - uCover, 1.16 - uCover * .8, d + .12); }
      void main() {
        float a = (vUv.x - .5) * 6.28318, b = (vUv.y - .5) * 3.14159; vec3 d = vec3(cos(b) * cos(a), sin(b), cos(b) * sin(a));
        float s = max(dot(d, uSun), 0.), y = max(d.y, 0.);
        vec3 c = mix(uLow, uTop, 1. - pow(1. - y, 3.2));
        c += uGlow * (pow(s, 5.) * .32 * (1. - y * .6) + pow(s, 48.) * .5 + pow(s, 900.) * 5.) * (1. - uNight);
        c = mix(c, uLow * 1.08 + uGlow * pow(s, 3.) * .3 * (1. - uNight), exp(-y * 13.) * .55);
        if (d.y > .035) {
          float t0 = 2. / d.y, t1 = 3.5 / d.y, dt = (t1 - t0) / float(uSteps), t = t0 + dt * h3(vec3(gl_FragCoord.xy, 1.)); float T = 1.; vec3 L = vec3(0.);
          float ph = .55 + 1.7 * pow(s, 9.);
          for (int i = 0; i < 24; i++) { if (i >= uSteps || T < .03) break; vec3 p = d * t; float k = cloud(p);
            if (k > .01) { float sh = cloud(p + uSun * .22) * .8 + cloud(p + uSun * .6) * .7; float e = exp(-sh * 2.1) * (1. - exp(-k * 5.)) * 1.5 + .1; float al = 1. - exp(-k * dt * 2.6); L += T * al * (uLight * uPower * .2 * e * ph + mix(uLow, uTop, .4) * .62); T *= 1. - al; } t += dt; }
          float far = smoothstep(.035, .2, d.y); c = mix(c, c * T + L, far);
        }
        if (d.y < 0.) c = mix(uLow * .9, uGround * (uLow + uLight * uPower * .16 * max(uSun.y, .05)), smoothstep(0., -.12, d.y));
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paint);
  quad.frustumCulled = false;
  const flat = new THREE.Scene().add(quad);
  const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { uPano: { value: pano.texture }, uSun: u.uSun, uGlow: u.uGlow, uNight: u.uNight },
    vertexShader: "varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }",
    fragmentShader: "varying vec3 vD; uniform sampler2D uPano; uniform vec3 uSun, uGlow; uniform float uNight; void main() { vec3 d = normalize(vD); vec2 q = vec2(atan(d.z, d.x) / 6.28318 + .5, asin(clamp(d.y, -1., 1.)) / 3.14159 + .5); vec3 c = textureLod(uPano, q, 0.).rgb; c += uGlow * smoothstep(.99985, .99994, dot(d, uSun)) * 14. * (1. - uNight) * step(0., d.y + .01);\n      if (uNight > .01 && d.y > 0.) { vec3 s = d * 260., i = floor(s); float r = fract(sin(dot(i, vec3(12.99, 78.23, 37.72))) * 43758.55); c += uNight * step(.9972, r) * smoothstep(.34, .0, length(fract(s) - .5)) * vec3(.85, .92, 1.) * fract(r * 9973.) * 1.6 * smoothstep(0., .3, d.y) * smoothstep(.09, .03, c.g); } gl_FragColor = vec4(c, 1.); }",
  }));
  dome.frustumCulled = false;
  dome.renderOrder = -100;

  const pmrem = new THREE.PMREMGenerator(renderer);
  let lit: THREE.WebGLRenderTarget | null = null;
  const last = new THREE.Vector3(9, 9, 9);
  const light = new THREE.Color();
  const mixer = new THREE.Color();
  let power = 1, count = 0;
  const read = (n: 1 | 2 | 3 | 4, deg: number, out: THREE.Color) => {
    let i = 1;
    while (i < HOURS.length - 1 && deg > HOURS[i][0]) i++;
    const a = HOURS[i - 1], b = HOURS[i], t = THREE.MathUtils.clamp((deg - a[0]) / (b[0] - a[0]), 0, 1);
    power = a[5] + (b[5] - a[5]) * t;
    return out.setHex(a[n]).lerp(mixer.setHex(b[n]), t);
  };

  return {
    dome, light, uniforms: u,
    /** The light for the whole scene. Give it to `scene.environment`. */
    get environment() { return lit!.texture; },
    get power() { return power; },
    /** Horizon colour, for haze in the distance. */
    haze: u.uLow.value,
    /** Points the sun and redraws the sky when it has moved enough to matter. Returns true when the light changed. */
    update(sun: THREE.Vector3, force = false) {
      const deg = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(sun.y, -1, 1)));
      read(4, deg, light);
      count++;
      if (lit && !force && (last.distanceToSquared(sun) < 0.00006 || count % 3)) return false;
      last.copy(sun);
      u.uSun.value.copy(sun);
      read(1, deg, u.uTop.value); read(2, deg, u.uLow.value); read(3, deg, u.uGlow.value); read(4, deg, u.uLight.value);
      u.uPower.value = power;
      u.uNight.value = THREE.MathUtils.smoothstep(-deg, 3, 10);
      const old = renderer.getRenderTarget();
      renderer.setRenderTarget(pano);
      renderer.render(flat, eye);
      renderer.setRenderTarget(old);
      lit = pmrem.fromEquirectangular(pano.texture, lit as never) as THREE.WebGLRenderTarget;
      return true;
    },
    dispose() { pano.dispose(); lit?.dispose(); pmrem.dispose(); paint.dispose(); quad.geometry.dispose(); },
  };
}

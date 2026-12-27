# The film engine

Copy it into a Next.js app with Tailwind (App Router, `@/` alias). `-n` keeps files that already exist:

```bash
cp -Rn ~/.claude/skills/3d-scroll-websites/assets/next/. .
```

```bash
npm install three gsap clsx tailwind-merge && npm install -D @types/three
```

Open `/starter`. If it runs, rename the `starter` folders to the site's name and begin replacing. Read the framework's own docs in the project before writing code if its version is newer than you know.

**Another framework?** `lib/cinema/*.ts` is plain TypeScript with no React, so it works in Vite, Astro, Vue or Svelte. Only `components/cinema/*` is React: rebuild `Film` as a tall section with a sticky screen inside, and call `mount` when the page is ready. For a site without a framework, use Vite.

## The parts

| File | What it does |
|---|---|
| `components/cinema/film.tsx` | Tall section, sticky screen, poster, canvas, loading line, fallback without WebGL |
| `lib/cinema/reel.ts` | Scroll becomes eased `p` (0 to 1). Also time, pointer, `still` for reduced motion, and the helpers `keys`, `smooth`, `windowed`, `lerp` |
| `lib/cinema/stage.ts` | Renderer, camera, bloom, vignette and grain. Lowers the pixel ratio on slow machines |
| `lib/cinema/beats.ts` | Words that arrive and leave by film time |
| `lib/cinema/depth-walk.ts` | Walks through still pictures with depth |
| `components/cinema/menu.tsx`, `use-past.ts` | Phone menu, and a menu bar that turns solid after the film |

A film is one function that returns its own clean-up:

```ts
export async function mountSite({ canvas, track, screen, progress }: FilmContext) {
  const stage = createStage(canvas, { fov: 35, background: 0x101010 });
  // load, build, add to stage.scene, call progress(0..1)
  const beats = createBeats(screen);
  const reel = createReel({ track, onFrame(r, dt) {
    const time = r.still ? 0 : r.time;
    stage.camera.position.z = keys([[0, 6], [0.2, 4], [0.35, 4], [0.6, 2]], r.p);
    beats.update(r.p, r.still);
    stage.render(time, dt);
  } });
  return () => { reel.destroy(); beats.destroy(); stage.dispose(); };
}
```

In the page, define `mount` **outside** the component and import the film lazily, so three.js never delays the first picture:

```tsx
const mount = (ctx: FilmContext) => import("./film").then((m) => m.mountSite(ctx));
```

## Timing

- 9 to 12 screens of scroll for 4 to 6 moments.
- `keys([[position, value], …], p)` eases between stops. Repeat a value to hold still while a line is on screen.
- Words: `data-beat="in from, in to, out from, out to"`. The opening beat starts **below zero** (`-0.1,-0.01,0.06,0.1`), so it is visible at once. The last beat has only two numbers, so it stays.
- Keep all times for one film at the top of its file. Words, camera and light must agree.
- Inside a beat, `data-lines` rises line by line, `data-rise` follows, `data-shade` is a soft shadow behind the text.

## Depth walk

`plate.mjs` prints a line like `room scale 0.4249 …`. Copy that number:

```ts
const PLATES: Plate[] = [
  { image: `${ASSETS}/street.webp`, depth: `${ASSETS}/street.bin`, scale: 0.4249, horizon: 0.47,
    door: { rect: [0.46, 0.31, 0.55, 0.73], kind: "slide" } },   // left, top, right, bottom of the doorway, 0 to 1
  { image: `${ASSETS}/room.webp`, depth: `${ASSETS}/room.bin`, scale: 0.5465, horizon: 0.47 },
];
const walk = await createDepthWalk(stage, PLATES, progress);
```

Pass `draw: () => walk.draw()` and `onResize: () => walk.fit()` to the stage, then call `walk.move(metres, look)` and `walk.open(index, amount)` on every frame. `walk.stops` tells you where each room begins. Open the door before the camera reaches it. Use `kind: "melt"` for a doorway with no door in it. Measure `rect` on the picture, don't guess it.

## Making it look expensive

- **Reflections:** metal, glass and gloss need an environment. Build a small scene of soft boxes and run it through `PMREMGenerator`. `RoomEnvironment` is fine for the grey version only.
- **Contact:** a soft dark patch where things touch the ground. Without it they float.
- **Colour:** set `SRGBColorSpace` on pictures. Use `NoToneMapping` for photos and `ACESFilmicToneMapping` or `AgXToneMapping` for lit objects.
- **Bloom:** strength about 0.15 with a high threshold. If you notice it, it is too much.
- **Pointer:** a few centimetres of drift, never a swing.
- **Imperfection:** small random turns, sizes and colours. Perfect repetition looks fake.

## Bugs already met

| What you see | Cause and fix |
|---|---|
| All headlines on top of each other before the film loads or without WebGL | Words are only timed once the film runs. `Film` hides every beat that doesn't start below zero. Keep that rule. |
| A see-through object disappears behind a backdrop | Transparent things draw after solid ones. Set `transparent: true` and `renderOrder` on both, or draw in separate passes. |
| Dark or white rim around cut-outs | Colour under the clear pixels is wrong. `cells.mjs` spreads the edge colour outwards. |
| Stretched smears beside furniture | The camera moved sideways too far, or the still has blur. Go forward, and ask for a sharp picture. |
| Jump when passing a door | The next room starts too early or late. Tune `lead` and `fade` on the door. |
| Quality drops for no reason | One slow frame while a picture uploads. Judge speed over many frames, as the stage does. |
| Menu bar stays clear after a jump link | An observer misses fast jumps. `usePast` listens to scrolling instead. |
| Letters lose their tails while rising | The line mask cuts them. Beats adds room and takes it back with a margin. |
| Headline lines too far apart | A Tailwind text size after `leading-…` resets it, and `cn()` drops yours. Put `leading-…` last. |
| The film's ground is a different colour from the page | Tone mapping changes it. Use `NoToneMapping`, and fade the vignette out before the film ends. |
| Film restarts on every click in the page | `mount` was created inside the component. Move it outside. |
| Page scrolls sideways on phones | Something is wider than the screen. Check `scrollWidth`, use `overflow-hidden` on that section, not on the page: it breaks sticky. |
| Fine in dev, slow after leaving the page | Something wasn't disposed. Return a clean-up for every geometry, material and texture. |

## Speed

- Aim for 55 fps or better on a laptop while scrolling, and test at phone size too.
- Instancing for anything repeated. Fewer pieces on phones (`Math.min(innerWidth, innerHeight) < 700`).
- Pixel ratio at most 2, or 1.75 on phones.
- The loop stops when the film is off screen or the tab is hidden. The reel already does this.

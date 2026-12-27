import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { clamp } from "./reel";

gsap.registerPlugin(SplitText);

const out = gsap.parseEase("power3.out");
const into = gsap.parseEase("power2.in");

/**
 * Drives the words. Give an element data-beat="in from, in to, out from, out to" in film time (0 to 1) and it
 * appears and leaves on its own. Inside it, [data-lines] rises line by line out of a mask, and [data-rise]
 * follows a little later. [data-shade] is a soft shadow behind the words that fades with them. Leave the last two numbers out to keep it on screen until the end.
 */
export function createBeats(root: HTMLElement) {
  const splits: SplitText[] = [];
  const beats = [...root.querySelectorAll<HTMLElement>("[data-beat]")].map((el) => {
    const [a, b, c = 9, d = 10] = (el.dataset.beat ?? "").split(",").map(Number);
    const lines: HTMLElement[][] = [];
    el.querySelectorAll<HTMLElement>("[data-lines]").forEach((node, i) => {
      lines[i] = [];
      splits.push(SplitText.create(node, {
        type: "lines", mask: "lines", autoSplit: true,
        onSplit(self) {
          lines[i] = self.lines as HTMLElement[];
          // Room for descenders and overhanging serifs, taken back by the margin so the leading stays the same.
          for (const mask of self.masks as HTMLElement[]) Object.assign(mask.style, { padding: "0.1em 0.08em 0.2em", margin: "-0.1em -0.08em -0.2em" });
        },
      }));
    });
    return { el, a, b, c, d, lines, rise: [...el.querySelectorAll<HTMLElement>("[data-rise]")], shade: el.querySelector<HTMLElement>("[data-shade]"), shown: true };
  });

  return {
    /** Call every frame with the film position. */
    update(p: number, still = false) {
      for (const beat of beats) {
        const { el, a, b, c, d } = beat;
        const on = p >= a - 0.0005 && p <= d;
        if (on !== beat.shown) {
          beat.shown = on;
          el.style.visibility = on ? "visible" : "hidden";
        }
        if (!on) continue;
        const enter = b > a ? clamp((p - a) / (b - a)) : 1;
        const leave = clamp((p - c) / (d - c));
        if (still) { el.style.opacity = String(Math.min(enter, 1 - leave)); continue; }
        el.style.opacity = String(1 - clamp(leave * 1.5 - 0.5));
        if (beat.shade) beat.shade.style.opacity = String(out(enter) * (1 - leave));
        let n = 0;
        for (const group of beat.lines) for (const line of group) {
          const t = clamp(enter * 1.6 - n * 0.14);
          const u = clamp(leave * 1.5 - n * 0.1);
          line.style.transform = `translate3d(0, ${((1 - out(t)) * 135 - into(u) * 135).toFixed(2)}%, 0)`;
          n++;
        }
        beat.rise.forEach((node, i) => {
          const t = out(clamp(enter * 1.8 - 0.5 - i * 0.1));
          node.style.opacity = String(t * (1 - clamp(leave * 2)));
          node.style.transform = `translate3d(0, ${((1 - t) * 22).toFixed(1)}px, 0)`;
        });
      }
    },
    destroy() { splits.forEach((s) => s.revert()); },
  };
}
